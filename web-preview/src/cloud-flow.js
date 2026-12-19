// The exhibit is a visual explanation of the internship integration, not a live cloud request.
export const CLOUD_STAGES=[
 {title:'Next.js',pages:[['LIVE SESSION REQUEST','Create or schedule a live session','Dynamic scheduling card','Admin access and eligibility checks']]},
 {title:'API Gateway',pages:[['REQUEST INTAKE','Receive the web request','Route it to the backend function','Next.js → API Gateway → Lambda']]},
 {title:'AWS Lambda',pages:[['SERVERLESS ORCHESTRATION','Process the live-session request','Coordinate Zoom API integration','Retry mechanism for failures']]},
 {title:'Zoom API',pages:[['MEETING SERVICE','Create the scheduled Zoom session','Return the meeting details','Integration with the Zoom platform']]},
 {title:'DynamoDB',pages:[['SESSION RECORDS','Store session scheduling details','Return the recorded session data','End-to-end feature delivery']]}
];
export const CLOUD_COLORS=['#247db8','#6d9fbe','#eb9828','#2385cf','#2da977'];
export function beginCloud(){return {stage:0,phase:'dwell',elapsed:0,done:false};}
export function advanceCloud(state,dt){
 if(state.done)return state;
 let s={...state,elapsed:state.elapsed+dt};
 const duration=s.phase==='dwell'?.66:1.24;
 while(s.elapsed>=duration&&!s.done){
  const extra=s.elapsed-duration;
  if(s.phase==='dwell'){if(s.stage===4)return {...s,elapsed:0,done:true};s={...s,phase:'travel',elapsed:extra};break;}
  s={...s,stage:s.stage+1,phase:'dwell',elapsed:extra};break;
 }
 return s;
}
