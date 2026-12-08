// Exact slot and equal-wallet odds for the public career pool.
import {pathToFileURL} from "node:url";
import {drawCost,filterCatalog,profileName,walletOdds} from "../src/data.js";

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  if(profileName!=="original")throw Error("The named illustrative target belongs to the original profile.");
  const match=id=>filterCatalog.find(f=>f.id===id).matches;
  const cases=[
    ["primary C",p=>p.pos==="C","enhanced",["C"]],
    ["any C role",match("C"),"enhanced",["C"]],
    ["MVP history",match("mvp"),"enhanced",["mvp"]],
    ["DEN target, franchise",p=>p.identityId==="orig-109","franchise",[]],
    ["DEN target, franchise + C",p=>p.identityId==="orig-109","franchise",["C"]],
    ["DEN target, franchise + C + All-Star",p=>p.identityId==="orig-109","franchise",["C","allStar"]],
    ["C role + block 80",p=>match("C")(p)&&match("attr-block")(p),"enhanced",["C","attr-block"]],
    ["MVP + Hall of Fame",p=>match("mvp")(p)&&match("hof")(p),"enhanced",["mvp","hof"]],
    ...["style-rebounder","style-playmaker","attr-threePoint","style-sixth","young"].map(id=>[id,match(id),"enhanced",[id]]),
    ["PG + C",p=>match("PG")(p)&&match("C")(p),"enhanced",["PG","C"]],
  ];
  const general={machine:"general"};
  for(const [label,goal,machine,filters] of cases){
    const selected={machine,team:"DEN",filters};
    for(const coins of [10,30,100]){
      const base=walletOdds(general,coins,goal),target=walletOdds(selected,coins,goal);
      const leftover=walletOdds(general,target.remaining,goal);
      console.log(JSON.stringify({label,coins,unitCost:drawCost(selected),general:base,filtered:target,
        withLeftoverGeneral:1-(1-target.chance)*(1-leftover.chance)}));
    }
  }
}
