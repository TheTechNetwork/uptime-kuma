const { describe, test } = require("node:test");
const assert = require("node:assert");
const net = require("node:net");
const { once } = require("node:events");
const { RedisMonitorType } = require("../../../server/monitor-types/redis");
const { PENDING, UP } = require("../../../src/util");

/**
 * Start a server that answers each Redis command (an array of bulk strings) with the given function
 * @param {(command: string) => string} answer Returns the raw reply for a command name
 * @returns {Promise<net.Server>} Listening server
 */
async function startFakeRedis(answer) {
    const server = net.createServer((socket) => {
        socket.on("error", () => {});
        socket.on("data", (data) => {
            // Each command starts with "*<count>\r\n$<length>\r\n<name>\r\n"
            for (const [, name] of data.toString().matchAll(/\*\d+\r\n\$\d+\r\n([A-Za-z]+)\r\n/g)) {
                socket.write(answer(name.toUpperCase()));
            }
        });
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    return server;
}

describe("RedisMonitorType", () => {
    test("check() sets status to UP when the server answers the ping", async () => {
        const server = await startFakeRedis((name) => (name === "PING" ? "+PONG\r\n" : "+OK\r\n"));
        const heartbeat = { msg: "", status: PENDING };
        try {
            await new RedisMonitorType().check(
                { databaseConnectionString: `redis://127.0.0.1:${server.address().port}`, ignoreTls: true },
                heartbeat,
                {}
            );
        } finally {
            server.close();
        }
        assert.strictEqual(heartbeat.status, UP);
        assert.strictEqual(heartbeat.msg, "PONG");
    });

    test("check() rejects once, without an unhandled rejection, when the server is not reachable", async () => {
        const server = await startFakeRedis(() => "+OK\r\n");
        const { port } = server.address();
        server.close();
        await once(server, "close");

        // The test runner fails this test on any unhandled rejection
        await assert.rejects(
            new RedisMonitorType().check(
                { databaseConnectionString: `redis://127.0.0.1:${port}`, ignoreTls: true },
                { msg: "", status: PENDING },
                {}
            ),
            /ECONNREFUSED/
        );
        await new Promise((resolve) => setTimeout(resolve, 50));
    });
});
