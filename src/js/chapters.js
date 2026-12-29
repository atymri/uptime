/* chapters.js: story structure based on System Design Interview, volumes 1-2.
   Only chapter 1 is playable. Later chapters stay locked until every level in
   them is actually built; listing a chapter here never opens unfinished work. */
const CHAPTERS=[
 {id:'first-shift',volume:1,book:[1,3],levels:7,open:true,art:'scale'},
 {id:'numbers',volume:1,book:[4,8],levels:5,open:false,art:'hash'},
 {id:'one-post',volume:1,book:[9,13],levels:5,open:false,art:'fanout'},
 {id:'big-file',volume:1,book:[14,16],levels:4,open:false,art:'video'},
 {id:'location',volume:2,book:[1,3],levels:3,open:false,art:'map'},
 {id:'queue-alarm',volume:2,book:[4,6],levels:3,open:false,art:'queue'},
 {id:'saved',volume:2,book:[7,10],levels:4,open:false,art:'storage'},
 {id:'money',volume:2,book:[11,13],levels:3,open:false,art:'exchange'},
];
const chapterLevels=()=>CHAPTERS.reduce((n,c)=>n+c.levels,0);
export {CHAPTERS,chapterLevels};
