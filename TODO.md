# TODO

- [x] Confirm MongoDB connection failure cause: error is `querySrv ECONNREFUSED`.
- [x] Update `server/mongotest.js` to use `process.env.MONGO_URI` and print actionable messaging.
- [ ] Replace Atlas `mongodb+srv://` URI in your env with Atlas NON-SRV `mongodb://...:27017,...` URI to fix DNS SRV failure.
- [ ] Run `node mongotest.js` again to verify connectivity.


