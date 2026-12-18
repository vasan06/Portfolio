export const COLORS=['#257bb8','#32ae71','#ee7b26','#d63f45','#9c65d6','#e3b32e'];
export const PORTFOLIO=[
 {title:'Languages & tools',pages:[['PROGRAMMING','Python · JavaScript · SQL · C','Flask · React · Next.js','Git · GitHub · Docker'],['WORKING STACK','AWS Lambda · API Gateway','DynamoDB · PostgreSQL','GitHub Actions · REST APIs']]},
 {title:'Hard & soft skills',pages:[['HARD SKILLS','Backend development','REST API integration · Databases','System design · Debugging'],['SOFT SKILLS','Problem solving','Iterative development','Collaboration during internship']]},
 {title:'Projects',pages:[['INTELLIGENT LOG FORENSICS','Flask · PostgreSQL · React','ML anomaly detection','MITRE ATT&CK mapping'],['DAYLOOP','Personal productivity app','Habits · Tasks · Finance','Ongoing product development'],['CHAOTICCLIPS','Media clipping workflow','Video extraction & editing','Automation experiments'],['ZENTAIL','Flask app rebuild','Responsive analytics','Interactive mobile-first design']]},
 {title:'Certifications & achievements',pages:[['GITHUB MILESTONE','1,000+ contributions','Milestone reached in Dec 2026','Continuous project development'],['CERTIFICATIONS','Verified credentials','Certificate details not yet supplied','No unverified credentials claimed']]},
 {title:'Research & publications',pages:[['RESEARCH INTERESTS','Machine learning anomaly detection','Web log forensics','Security event classification'],['PUBLICATIONS','Paper details not yet supplied','Titles and publication links','Will be added when verified']]},
 {title:'Contact & profiles',pages:[['GITHUB','github.com/vasan06','Open GitHub profile','Tap the link button'],['LINKEDIN & CONTACT','Keerthivasan R','LinkedIn and email links','Awaiting confirmed details']]}
];
export function makeDrawBag(random=Math.random) {
 let bag=[],last=-1;
 const refill=()=>{bag=[0,1,2,3,4,5];for(let i=bag.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}if(bag[0]===last)[bag[0],bag[1]]=[bag[1],bag[0]];};
 return {draw(){if(!bag.length)refill();last=bag.shift();return last;},choose(i){if(i<0||i>5)throw Error('Invalid destination');bag=bag.filter(x=>x!==i);last=i;return i;}};
}
