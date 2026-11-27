# Flippix ($FLIPPIX)

Static site, flat file structure: drop the folder on Vercel or push it to a GitHub repo as-is. No build step.

## Before launch, edit `core.js` (top of the file)

```js
const FLIPPIX = {
  contract: '',                       // paste the pump.fun mint once live
  x: 'https://x.com/FlippixSol',      // your real X link
  ...
};
```

With `contract` empty the site says "Contract posted on X at launch". Once filled in, the contract chip copies it, the token page's Buy button links to pump.fun, and the mint inspector pre-fills it.

## Pages

- `index.html`: home (flip-tile hero, three jobs, request journey, 14 live networks, pixel wall, failover demo, stamp-a-block, ask-a-chain, pump kit, $FLIPPIX)
- `console.html`: overview, endpoints, playground, endpoint test, validators, rewards, node planner, pump kit + wallet lookup
- `networks.html`, `status.html`, `guide.html`, `token.html`

All live numbers come from public nodes (publicnode.com) and are fetched in the visitor's browser. The site shows no prices or market data.
