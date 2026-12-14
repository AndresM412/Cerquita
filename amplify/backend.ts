import { defineBackend } from '@aws-amplify/backend';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { searchNearby } from './functions/search-nearby/resource';
import { createLocationApiKey } from './location/resource';
import { publishShowcase } from './functions/publish-showcase/resource';

const backend = defineBackend({
  auth,
  data,
  storage,
  searchNearby,
  publishShowcase,
});

// searchNearby hace Scan de la tabla Business: solo lectura y solo esa tabla
const businessTable = backend.data.resources.tables['Business'];
businessTable.grantReadData(backend.searchNearby.resources.lambda);
backend.searchNearby.addEnvironment('BUSINESS_TABLE_NAME', businessTable.tableName);

// Amazon Location: el front lee la key de amplify_outputs.json → custom.location
const location = createLocationApiKey(backend.createStack('location'));
backend.addOutput({ custom: { location } });

const publisher = backend.publishShowcase.resources.lambda;
const productTable = backend.data.resources.tables.Product;
const photos = backend.storage.resources.bucket;
businessTable.grant(publisher, 'dynamodb:GetItem', 'dynamodb:PutItem', 'dynamodb:ConditionCheckItem');
productTable.grant(publisher, 'dynamodb:GetItem', 'dynamodb:PutItem');
photos.grantPut(publisher, 'business-photos/published/*');
backend.publishShowcase.addEnvironment('BUSINESS_TABLE_NAME', businessTable.tableName);
backend.publishShowcase.addEnvironment('PRODUCT_TABLE_NAME', productTable.tableName);
backend.publishShowcase.addEnvironment('PHOTOS_BUCKET_NAME', photos.bucketName);
