const ws = new WebSocket("wss://ws.bitget.com/v3/ws/public");

async function getData(url) {
  const data = await fetch(url);
  const dataJson = await data.json();
  return dataJson.data;
}

export async function fetchInstruments(){
  const url = "https://api.bitget.com/api/v3/market/instruments?category=SPOT";
  const instruments = await getData(url);
  const instrumentsMap = new Map();
  instruments.forEach(x => {
    instrumentsMap.set(x.symbol, [x.baseCoin, x.quoteCoin])
  });
  return instrumentsMap
};

// console.log(await fetchInstruments())

// ws.onopen = () => {
//   console.log("connected");

//   ws.send(JSON.stringify({
//     op: "subscribe",
//     args: [
//       {
//         instType: "spot",
//         topic: "ticker",
//         symbol: "BTCUSDT"
//       }
//     ]
//   }));
// };

// ws.onmessage = (event) => {
//   const msg = JSON.parse(event.data);
//   if (!msg.data || !msg.data[0]) return;
//   const symbol = msg.arg.symbol;
//   const lastPrice = msg.data[0].lastPrice;
//   console.log(symbol, lastPrice)
// };

process.on("SIGINT", () => {
  console.log("\nStopping scanner...");

  ws.close(); 

  process.exit(0);
});