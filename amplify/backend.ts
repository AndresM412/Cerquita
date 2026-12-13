import { defineBackend } from '@aws-amplify/backend';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { searchNearby } from './functions/search-nearby/resource';

const backend = defineBackend({
  auth,
  data,
  storage,
  searchNearby,
});

// searchNearby hace Scan de la tabla Business: solo lectura y solo esa tabla
const businessTable = backend.data.resources.tables['Business'];
businessTable.grantReadData(backend.searchNearby.resources.lambda);
backend.searchNearby.addEnvironment('BUSINESS_TABLE_NAME', businessTable.tableName);
