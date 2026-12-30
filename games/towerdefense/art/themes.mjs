export const THEMES = {
  valley: { ground: "#7fae4a", low: "#5b8d3e", high: "#a9c95c", edge: "#3f6b39", road: "#c9a66e", roadEdge: "#7c5a3b", stone: "#dcc394",
    water: "#3f9fc0", shore: "#d9c48a", leaf: "#5fa03c", pine: "#3d7d4a", trunk: "#7a5233", rock: "#a3a59a", bloom: ["#ffe27a", "#ff9fb0", "#ffffff"], mood: "motes", light: "#fff3b0" },
  forest: { ground: "#4f8248", low: "#345f3f", high: "#71a052", edge: "#234534", road: "#a68a62", roadEdge: "#57432f", stone: "#bea680",
    water: "#2f7f8f", shore: "#8f9a62", leaf: "#3f8248", pine: "#25604a", trunk: "#5d412f", rock: "#808d86", bloom: ["#c9a2ff", "#8fe3d0", "#ffe27a"], mood: "fireflies", light: "#c8ff9a" },
  snow: { ground: "#dbe7f2", low: "#a9c1dc", high: "#ffffff", edge: "#7d9cc4", road: "#b7a896", roadEdge: "#77738a", stone: "#d6cec4",
    water: "#7fc6e6", shore: "#f4fbff", leaf: "#9cc2cf", pine: "#3f7f80", trunk: "#66503f", rock: "#8e9db4", bloom: ["#b9d6ee"], mood: "snow", light: "#ffffff" },
  marsh: { ground: "#74814a", low: "#4e6142", high: "#96994f", edge: "#33472f", road: "#8f7350", roadEdge: "#4a3a2b", stone: "#a98f68",
    water: "#4b7a5c", shore: "#5d5a3a", leaf: "#6a8a3c", pine: "#40613f", trunk: "#594b3c", rock: "#7c8272", bloom: ["#d7e36c", "#e59ad0"], mood: "fireflies", light: "#e4ff8a" },
  ember: { ground: "#8d5a45", low: "#64403c", high: "#ad7350", edge: "#3f2a32", road: "#c79a6f", roadEdge: "#54323a", stone: "#deb589",
    water: "#ff7a26", shore: "#3a2026", leaf: "#a5673f", pine: "#6d4a44", trunk: "#4b343a", rock: "#77595a", bloom: ["#ffb14a"], mood: "embers", light: "#ffb066" },
  keep: { ground: "#5a5a80", low: "#403f66", high: "#75739a", edge: "#29264a", road: "#a093a8", roadEdge: "#373058", stone: "#c1b4c6",
    water: "#a45be0", shore: "#33284f", leaf: "#6b6aa0", pine: "#3e4a78", trunk: "#45375a", rock: "#7a76a0", bloom: ["#d8a2ff"], mood: "embers", light: "#d79cff" },
};
/** Repeatable noise in 0..1. */
export const noise = (a, b = 0) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
