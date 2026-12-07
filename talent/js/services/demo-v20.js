/* Local repository boundary for NEW v20 entities only. Legacy db remains authoritative. */
window.FL20Repository={read(){return db.enterpriseV20},commit(fn){const snapshot=structuredClone(db);try{const result=fn(db.enterpriseV20,db);persist();return result}catch(e){for(const k of Object.keys(db))delete db[k];Object.assign(db,snapshot);throw e}}};
