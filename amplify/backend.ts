import { defineBackend } from '@aws-amplify/backend';
import { Stack } from 'aws-cdk-lib';
import { PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { searchNearby } from './functions/search-nearby/resource';
import { aiSearch, NOVA_MODEL_ID } from './functions/ai-search/resource';
import { describeProduct } from './functions/describe-product/resource';
import { createLocationApiKey } from './location/resource';

const backend = defineBackend({
  auth,
  data,
  storage,
  searchNearby,
  aiSearch,
  describeProduct,
});

// searchNearby hace Scan de la tabla Business: solo lectura y solo esa tabla
const businessTable = backend.data.resources.tables['Business'];
businessTable.grantReadData(backend.searchNearby.resources.lambda);
backend.searchNearby.addEnvironment('BUSINESS_TABLE_NAME', businessTable.tableName);

// Amazon Location: el front lee la key de amplify_outputs.json → custom.location
const location = createLocationApiKey(backend.createStack('location'));
const productSuggestionsEnabled = process.env.CERQUITA_PRODUCT_SUGGESTIONS === 'true';
backend.addOutput({ custom: { location, ...(productSuggestionsEnabled ? { productSuggestionsEnabled: true } : {}) } });
backend.describeProduct.addEnvironment('PRODUCT_SUGGESTIONS_ENABLED', String(productSuggestionsEnabled));

// Bedrock solo permite este perfil US de Nova 2 Lite y sus destinos desde Ohio.
// aiSearch no recibe permisos de DynamoDB, S3 ni PrivateLocation.
const aiStack = Stack.of(backend.aiSearch.resources.lambda);
const novaPolicy = () => new PolicyStatement({
  actions: ['bedrock:InvokeModel'],
  resources: [
    `arn:${aiStack.partition}:bedrock:${aiStack.region}:${aiStack.account}:inference-profile/${NOVA_MODEL_ID}`,
    ...['us-east-1', 'us-east-2', 'us-west-2'].map((region) =>
      `arn:${aiStack.partition}:bedrock:${region}::foundation-model/amazon.nova-2-lite-v1:0`,
    ),
  ],
});
backend.aiSearch.resources.lambda.addToRolePolicy(novaPolicy());

if (productSuggestionsEnabled) {
  const suggestionLambda = backend.describeProduct.resources.lambda;
  suggestionLambda.addToRolePolicy(novaPolicy());
  // DetectLabels no admite permisos por ARN de recurso.
  suggestionLambda.addToRolePolicy(new PolicyStatement({
    actions: ['rekognition:DetectLabels'],
    resources: ['*'],
  }));
}
