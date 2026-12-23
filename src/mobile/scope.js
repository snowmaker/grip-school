// A phone ride and a desktop certificate are different achievements. Even the
// tutorial flags, sound preferences and the Daily never overwrite each other.
const localStorage={
 getItem:key=>window.localStorage.getItem('grip_phone_'+key),
 setItem:(key,value)=>window.localStorage.setItem('grip_phone_'+key,value)
};
let weather='golden',turning=null,gongMotion=0;
const WEATHER={golden:{mu:.25},fog:{mu:.09}};
// A short ride needs neither an exam checkpoint nor an input tape. Marks
// are still recorded in full, with the stop positions, times and corrections.
function writeCheckpoint(){}
function takeFrame(){}
function renderNotes(){}
