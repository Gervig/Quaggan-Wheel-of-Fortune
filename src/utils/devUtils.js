// Utility function to generate placeholder text
export default function loremIpsum(wordCount = 100) {
  const words = "Lorem ipsum dolor sit amet consectetur adipisicing elit".split(
    " "
  );
  let result = "";
    for (let i = 0; i < wordCount; i++) {
        result += words[Math.floor(Math.random() * words.length)] + " ";
    }
  return result.trim();
} 
