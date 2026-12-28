const { rmSync } = require("node:fs");
const Database = require("../server/database");
const { Settings } = require("../server/settings");
class TestDB {
    dataDir;

    constructor(dir = "./data/test") {
        this.dataDir = dir;
    }

    async create() {
        Database.initDataDir({ "data-dir": this.dataDir });
        Database.dbConfig = {
            type: "sqlite",
        };
        Database.writeDBConfig(Database.dbConfig);
        await Database.connect(true);
        await Database.patch();
    }

    async destroy() {
        await Database.close();
        Settings.stopCacheCleaner();
        if (this.dataDir) {
            try {
                rmSync(this.dataDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
            } catch (e) {
                console.error("Windows may hold file lock?");
                console.error(e);
            }
        }
    }
}

module.exports = TestDB;
