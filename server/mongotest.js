const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);
const { MongoClient } = require("mongodb");

const uri =
  process.env.MONGO_URI ||
  "mongodb+srv://zaimasohail224_db_user:OagIY2Kjo0OxRbUd@cluster0.yrxi2sb.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0";

async function run() {
  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 8000,
  });

  try {
    await client.connect();
    console.log("✅ Connected");
  } catch (err) {
    console.error("❌ MongoDB Connection Error:");
    console.error(err);
    console.error(
      "\nIf this error mentions 'querySrv' and 'ECONNREFUSED', your network/DNS cannot resolve Atlas SRV records (mongodb+srv). Fix by using the Atlas NON-SRV URI (mongodb://...:27017,...) or change DNS/VPN settings."
    );
  } finally {
    await client.close().catch(() => {});
  }
}

run();

