const request = require("superagent");
const { Order } = require("./order");

const hostname = "127.0.0.1"

const fetchOrders = () => {
  const apiRequest = request.get(`http://${hostname}:${process.env.API_PORT}/orders`);
  if (process.env.AUTH_TOKEN) {
    apiRequest.set("Authorization", `Bearer ${process.env.AUTH_TOKEN}`);
  }
  return apiRequest.then(
    (res) => {
      return res.body.reduce((acc, o) => {
        acc.push(new Order(o.id, o.items));
        return acc;
      }, []);
    },
    (err) => {
      console.log(err)
      throw new Error(`Error from response: ${err.body}`);
    }
  );
};

module.exports = {
  fetchOrders,
};
