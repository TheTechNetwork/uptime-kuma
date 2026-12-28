const { MonitorType } = require("./monitor-type");
const { UP } = require("../../src/util");
const redis = require("redis");

class RedisMonitorType extends MonitorType {
    name = "redis";

    /**
     * @inheritdoc
     */
    async check(monitor, heartbeat, _server) {
        heartbeat.msg = await this.redisPingAsync(monitor.databaseConnectionString, !monitor.ignoreTls);
        heartbeat.status = UP;
    }

    /**
     * Redis server ping
     * @param {string} dsn The redis connection string
     * @param {boolean} rejectUnauthorized If false, allows unverified server certificates.
     * @returns {Promise<any>} Response from redis server
     */
    redisPingAsync(dsn, rejectUnauthorized) {
        return new Promise((resolve, reject) => {
            const client = redis.createClient({
                url: dsn,
                socket: {
                    rejectUnauthorized,
                },
            });
            client.on("error", (err) => {
                if (client.isOpen) {
                    client.destroy();
                }
                reject(err);
            });
            client
                .connect()
                .then(() => client.ping())
                .then((res) => {
                    if (client.isOpen) {
                        client.destroy();
                    }
                    resolve(res);
                })
                .catch((error) => reject(error)); // connect() also rejects after an "error" event
        });
    }
}

module.exports = {
    RedisMonitorType,
};
