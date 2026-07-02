
import {fetchInstruments} from "./listener.js"

//  cd D:\Projects\Parallax\'V2 - TS'

  const budget = 100;
  const startCoin = "USDT";
  const minProfit = 4;
  const coins = new Set(['BTC', 'ETH', 'BNB', 'USDT', 'USDC']
        .sort((a,b) => b.length - a.length));

console.log(await runScanner())

async function runScanner(){
  const state = await initializeScanner()

  return state
}

async function initializeScanner(){
  const quoted = await fetchInstruments();
  const graph = createGraph(quoted);
  const paths = triangles(graph, startCoin);
  const pairs = pairsUsed(paths, quoted)
  return pairs;
};

function iterateScanner(initState, newPrices){
  const commission = 0.001;
  const scannedPaths = pathsScanner(initState.paths, updatePrices(newPrices), budget, commission);
  const profitables = profitablePaths(scannedPaths, minProfit);
  return profitables
};

function updatePrices(newPrices){
  return pairLookup(newPrices);
}

// function quotedPairs(prices, coins){
//   const quotedPrices = prices.map( ({symbol, price}) => { 
//     const parsed = parseSymbol(symbol, coins);
//     if(parsed){
//       return {
//         base : parsed.base,
//         quote : parsed.quote,
//         price : Number(price)
//       };
//     };
//   }).filter(Boolean);
//   return quotedPrices
// };

// function parseSymbol(symbol, coinsSet){
//   for(const coin of coinsSet){
//     if(symbol.endsWith(coin)){
//       const quote = coin;
//       const base = symbol.slice(0, -quote.length);
//       if(coinsSet.has(base)){
//         return {base, quote};
//       };
//     };
//   };
// };

function createGraph(quoted){
  const graph = new Map();
  for(const [_, [quote, base]] of quoted){

    if(!graph.has(base)) graph.set(base, new Set());
    if(!graph.has(quote)) graph.set(quote, new Set());

    graph.get(base).add(quote);
    graph.get(quote).add(base);
  };
  return graph;
};

function triangles(graph, startCoin){
  const paths = [];

  if(!graph.has(startCoin)){
    return [];
  }

  for(const neighbour of graph.get(startCoin)){
    for(const secondNeighbour of graph.get(neighbour)){

      if(graph.get(secondNeighbour).has(startCoin) && 
      neighbour !== startCoin && 
      secondNeighbour !== neighbour && 
      secondNeighbour !== startCoin){

        paths.push([startCoin, neighbour, secondNeighbour, startCoin]);
      };
    };
  };
  return paths;
};

function pairsUsed(paths, quoted) {
  const pairsSet = new Set()
  for(const triangle of paths){
    for(let i = 0; i <= 2; i++){

      const curr1 = triangle[i];
      const curr2 = triangle[i+1];

      const direct = curr1 + curr2;
      const reverse = curr2 + curr1;

      if(quoted.has(direct)){
        pairsSet.add(direct)
      } else if(quoted.has(reverse)){
        pairsSet.add(reverse)
      }
    }
  }
  return pairsSet
}

function pathsScanner(paths, lookup, budget, commission){
  const scanResult = [];

  for(let i = 0; i < paths.length; i++){
    const scanned = calculatePath(paths[i], lookup, budget, commission)
    if (scanned.success){
      scanResult.push({
        path : paths[i],
        success : scanned.success,
        budget : scanned.budget,
        profit : scanned.profit
      });
    } 
    else{
      scanResult.push({
        path : paths[i],
        success : scanned.success,
        error : scanned.error
      });
    };
  };
  return scanResult;
};

function calculatePath(path, lookup, budget, commission){
  const startBudget = budget;

  for(let i = 0; i < path.length - 1; i++){
   budget = convert(budget, path[i], path[i+1], commission, lookup)
   if (budget === null){
    return {
      success : false,
      error : `FAILED at ${path[i]} -> ${path[i+1]}`
    };
   };
  };
  const profit = ((budget - startBudget) / startBudget) * 100
  return {
    success : true,
    budget : Number(budget.toFixed(2)),
    profit : Number(profit.toFixed(2))
  };
};

function pairLookup(prices){
  const lookup = new Map();
  for(const pair of prices){
    if(pair.symbol && pair.price)
      lookup.set(pair.symbol, Number(pair.price))
    }
  return lookup
}

function convert(budget, from, to, commission, lookup){
  let result = budget
  const straight = `${from}${to}`;
  const reverse = `${to}${from}`;

  if(lookup.has(straight)){
    result *= lookup.get(straight);
  }
  else if(lookup.has(reverse)){
    result /= lookup.get(reverse);
  }
  else {
    return null;
  }

  const afterCommission = result * (1 - commission);
  return afterCommission;
};

function profitablePaths(scannedPaths, minProfit = 0){
  return scannedPaths
    .filter(x => (x.success && x.profit >= minProfit))
    .sort((a, b) => b.profit - a.profit);
};

