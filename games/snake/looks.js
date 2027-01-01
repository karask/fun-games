// The colours and plants of each world. scene.js and terrain-art.js do the painting.
export const LOOKS = {
    jungle: {
        sky: ['#0b0830', '#0a2347', '#053b41'], soil: ['#060b1d', '#0c2230', '#123a35', '#1b1644'],
        line: '#3fe8d6', leaf: ['#06222c', '#0a3a38', '#0f5a45'], edge: '#39f0c8', bloom: ['#ff4fb4', '#4fe9ff', '#b6ff4a', '#a56bff'],
        plants: ['leaf', 'leaf', 'fern'], middle: 'trunks', stars: 90, grass: true,
        block: { top: '#4d6f78', side: '#1c3140', rim: '#57f0b0', detail: '#43c463' }, gate: ['#39f0c8', '#eafff4'],
    },
    reef: {
        sky: ['#041a45', '#065070', '#08766f'], soil: ['#041230', '#07304c', '#0a5158', '#34205c'],
        line: '#5fe9ff', leaf: ['#082a4e', '#0c4d6c', '#127a86'], edge: '#5ff5ff', bloom: ['#ff6f91', '#ffb35c', '#c77dff', '#5ff5d0'],
        plants: ['coral', 'kelp', 'coral'], middle: 'rays', stars: 0, grass: true,
        block: { top: '#c2567f', side: '#54204f', rim: '#ffa3b8', detail: '#ffc06a' }, gate: ['#5fe9ff', '#ffffff'],
    },
    forge: {
        sky: ['#16050c', '#4d1014', '#b3380f'], soil: ['#10060a', '#260e12', '#43160f', '#330b20'],
        line: '#ff9a4a', leaf: ['#12060b', '#220e16', '#3b1719'], edge: '#ff7a2e', bloom: ['#ff5a1f', '#ffc23d', '#ff2e4d', '#ffe08a'],
        plants: ['spike', 'spike', 'spike'], middle: 'volcanoes', stars: 0, grass: false,
        block: { top: '#5b4550', side: '#1e1218', rim: '#ff8a3d', detail: '#ffb02e' }, gate: ['#ff6a1f', '#ffe98a'],
    },
    ice: {
        sky: ['#050d30', '#123c74', '#3a7fa6'], soil: ['#06112c', '#0f2c52', '#184868', '#272563'],
        line: '#a8f0ff', leaf: ['#0b2449', '#174576', '#3a7cae'], edge: '#c9f6ff', bloom: ['#7dfff0', '#a99bff', '#ffffff', '#7dc4ff'],
        plants: ['crystal', 'pine', 'crystal'], middle: 'aurora', stars: 120, grass: false,
        block: { top: '#8fd0f0', side: '#2c5f9a', rim: '#eafcff', detail: '#ffffff' }, gate: ['#7dc4ff', '#ffffff'],
    },
    void: {
        sky: ['#05020f', '#170a3a', '#3f0f60'], soil: ['#05030f', '#0f0928', '#1b1048', '#360d46'],
        line: '#c79bff', leaf: ['#0c0722', '#1d1043', '#371a6e'], edge: '#d08bff', bloom: ['#ff5fd0', '#6fd8ff', '#ffe36b', '#9b7bff'],
        plants: ['crystal', 'rock', 'crystal'], middle: 'planets', stars: 260, grass: false,
        block: { top: '#4a3a86', side: '#170f38', rim: '#d79bff', detail: '#6fd8ff' }, gate: ['#ff4fd0', '#ffe3ff'],
    },
};
