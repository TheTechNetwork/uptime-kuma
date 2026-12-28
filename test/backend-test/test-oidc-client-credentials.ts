import { afterEach, beforeEach, describe, test } from "node:test";
import assert from "node:assert";
import { createServer } from "node:http";
import type { IncomingHttpHeaders, Server } from "node:http";
import type { AddressInfo } from "node:net";
import { getOidcTokenClientCredentials } from "../../server/util";

describe("getOidcTokenClientCredentials()", () => {
    let server: Server;
    let endpoint: string;
    let status: number;
    let reply: object;
    let received: { headers: IncomingHttpHeaders; body: URLSearchParams };

    beforeEach(async () => {
        status = 200;
        reply = { access_token: "token-1", token_type: "Bearer", expires_in: 60 };
        server = createServer(async (req, res) => {
            let body = "";
            for await (const chunk of req) {
                body += chunk;
            }
            received = { headers: req.headers, body: new URLSearchParams(body) };
            res.writeHead(status, { "content-type": "application/json" });
            res.end(JSON.stringify(reply));
        });
        await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
        endpoint = `http://127.0.0.1:${(server.address() as AddressInfo).port}/token`;
    });

    afterEach(() => {
        server.closeAllConnections();
        server.close();
    });

    test("client_secret_basic keeps dashes and dots readable", async () => {
        const token = await getOidcTokenClientCredentials(endpoint, "my-app.id", "s3cret_&-x", "read write", "api");

        const credentials = Buffer.from(received.headers.authorization!.split(" ")[1], "base64").toString();
        assert.strictEqual(credentials, "my-app.id:s3cret_%26-x");
        assert.deepStrictEqual(Object.fromEntries(received.body), {
            grant_type: "client_credentials",
            scope: "read write",
            audience: "api",
        });
        assert.strictEqual(`${token.token_type} ${token.access_token}`, "Bearer token-1");
        const secondsLeft = token.expires_at! - Date.now() / 1000;
        assert.ok(secondsLeft > 50 && secondsLeft <= 60, `expires in ${secondsLeft} s`);
    });

    test("client_secret_post sends the credentials in the body", async () => {
        await getOidcTokenClientCredentials(endpoint, "app", "secret", "", "", "client_secret_post");

        assert.strictEqual(received.headers.authorization, undefined);
        assert.deepStrictEqual(Object.fromEntries(received.body), {
            grant_type: "client_credentials",
            client_id: "app",
            client_secret: "secret",
        });
    });

    test("leaves expires_at out when the provider sends no lifetime", async () => {
        reply = { access_token: "token-1", token_type: "bearer" };
        const token = await getOidcTokenClientCredentials(endpoint, "app", "secret", "", "");
        assert.strictEqual(token.expires_at, undefined);
    });

    test("rejects when the provider refuses the credentials", async () => {
        status = 401;
        reply = { error: "invalid_client" };
        await assert.rejects(getOidcTokenClientCredentials(endpoint, "app", "wrong", "", ""));
    });
});
