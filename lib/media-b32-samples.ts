const saved={
 wav: ['mono-pedal.wav','UklGRjQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YRAAAACi/i7/AADCAbQAAABg/9T+'],
 lrc: ['repeated-practice.lrc','W3RpOk9yaWdpbmFsIGNvdW50aW5nIHByYWN0aWNlXQpbMDA6MDEuMjBdWzAwOjA1LjAwMF1PbmUsIHR3bywgYnJlYXRoZQpbMDA6MDMuNTBdSG9sZCB0aGUgYmVhdAo='],
 mid: ['tempo-lesson.mid','TVRoZAAAAAYAAAABAeBNVHJrAAAAFQCQPFCDYP9RAw9CQINggDwAAP8vAA=='],
} as const;
export function mediaB32Sample(type:keyof typeof saved){
 const [name,base64]=saved[type];
 return [new File([Uint8Array.from(atob(base64),c=>c.charCodeAt(0))],name)];
}
