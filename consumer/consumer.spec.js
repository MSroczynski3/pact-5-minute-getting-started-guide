// Setting up our test framework
const chai = require("chai");
const chaiAsPromised = require("chai-as-promised").default;
chai.use(chaiAsPromised);
const { expect } = chai;

// We need Pact in order to use it in our test
const { provider } = require("../pact");
const { Matchers } = require("@pact-foundation/pact");
const { eachLike } = Matchers;

// Importing our system under test (the orderClient) and our Order model
const { Order } = require("./order");
const { fetchOrders } = require("./orderClient");

// This is where we start writing our test
describe("Pact with Order API", () => {
  describe("given there are orders", () => {
    const itemProperties = {
      name: "burger",
      quantity: 2,
      value: 100,
    };

    const orderProperties = {
      id: 1,
      items: eachLike(itemProperties),
    };

    describe("when a call to the API is made", () => {
      it("will receive the list of current orders", async () => {
        await provider
          .addInteraction()
          .given("there are orders")
          .uponReceiving("a request for orders")
          .withRequest("GET", "/orders")
          .willRespondWith(200, (builder) => {
            builder.headers({ "Content-Type": "application/json; charset=utf-8" });
            builder.jsonBody(eachLike(orderProperties));
          })
          .executeTest(async (mockserver) => {
            process.env.API_PORT = mockserver.port;
            await expect(fetchOrders()).to.eventually.have.deep.members([
              new Order(orderProperties.id, [itemProperties]),
            ]);
          });
      });
    });
  });
});

describe("Pact with Order API - no orders", () => {
  describe("given there are no orders", () => {
    describe("when a call to the API is made", () => {
      it("will receive an empty list of orders", async () => {
        await provider
          .addInteraction()
          .given("there are no orders")
          .uponReceiving("a request for orders")
          .withRequest("GET", "/orders")
          .willRespondWith(200, (builder) => {
            builder.headers({ "Content-Type": "application/json; charset=utf-8" });
            builder.jsonBody([]);
          })
          .executeTest(async (mockserver) => {
            process.env.API_PORT = mockserver.port;
            await expect(fetchOrders()).to.eventually.deep.equal([]);
          });
      });
    });
  });
});

describe("Pact with Order API - unauthenticated", () => {
  it("will reject a request without authentication", async () => {
    await provider
      .addInteraction()
      .given("the request is unauthenticated")
      .uponReceiving("a request for orders without authentication")
      .withRequest("GET", "/orders")
      .willRespondWith(401, (builder) => {
        builder.headers({ "Content-Type": "application/json; charset=utf-8" });
        builder.jsonBody({ error: "Unauthorized" });
      })
      .executeTest(async (mockserver) => {
        process.env.API_PORT = mockserver.port;
        await expect(fetchOrders()).to.be.rejected;
      });
  });
});

describe("Pact with Order API - unauthorized", () => {
  it("will reject an authenticated request without permission", async () => {
    await provider
      .addInteraction()
      .given("the authenticated user is not permitted")
      .uponReceiving("a request for orders from a user without permission")
      .withRequest("GET", "/orders", (builder) => {
        builder.headers({ Authorization: "Bearer forbidden-user" });
      })
      .willRespondWith(403, (builder) => {
        builder.headers({ "Content-Type": "application/json; charset=utf-8" });
        builder.jsonBody({ error: "Forbidden" });
      })
      .executeTest(async (mockserver) => {
        process.env.API_PORT = mockserver.port;
        process.env.AUTH_TOKEN = "forbidden-user";
        try {
          await expect(fetchOrders()).to.be.rejected;
        } finally {
          delete process.env.AUTH_TOKEN;
        }
      });
  });
});
