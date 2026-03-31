import axios from 'axios';

const SCHEMA_CACHE_KEY = 'civil-case-schemas-cache';

class SchemaEngine {
  constructor() {
    this.cache = this.loadCache();
  }

  loadCache() {
    try {
      const stored = localStorage.getItem(SCHEMA_CACHE_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  }

  saveCache() {
    try {
      localStorage.setItem(SCHEMA_CACHE_KEY, JSON.stringify(this.cache));
    } catch (e) {
      console.warn("Could not save schema to local storage", e);
    }
  }

  async getSchema(formKey) {
    if (this.cache[formKey]) {
      console.log(`[SchemaEngine] Cache hit for ${formKey}`);
      return this.cache[formKey];
    }

    try {
      // Extract the clean key since Spring MVC cannot route path variables with slashes easily
      let cleanKey = formKey;
      if (formKey.includes('/')) {
          cleanKey = formKey.substring(formKey.lastIndexOf('/') + 1);
      }

      console.log(`[SchemaEngine] Fetching schema for ${cleanKey} from backend...`);
      const response = await axios.get(`/api/civil-cases/schemas/${cleanKey}/ui`);
      const schemaData = response.data;
      
      this.cache[formKey] = schemaData;
      this.saveCache();
      
      return schemaData;
    } catch (error) {
      console.error(`[SchemaEngine] Failed to fetch schema for ${formKey}`, error);
      throw error;
    }
  }
}

export const schemaEngine = new SchemaEngine();
