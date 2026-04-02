import CryptoJS from "crypto-js";

const SECRET_KEY = "cyber_chat_e2e_key_2024"; // In a real app, this would be room-specific or exchanged via DH

export const encryptMessage = (message: string): string => {
  return CryptoJS.AES.encrypt(message, SECRET_KEY).toString();
};

export const decryptMessage = (ciphertext: string): string => {
  try {
    const bytes = CryptoJS.AES.decrypt(ciphertext, SECRET_KEY);
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch (error) {
    return "[Encrypted Message]";
  }
};

export const generateAnonymousUser = () => {
  const adjectives = ["Silent", "Neon", "Cyber", "Ghost", "Void", "Quantum", "Shadow", "Pulse"];
  const nouns = ["Stalker", "Runner", "Hacker", "Drifter", "Entity", "Protocol", "Node", "Signal"];
  const colors = ["#00f2ff", "#ff00ff", "#7000ff", "#00ff88", "#ff8800", "#ff0044"];
  
  const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const number = Math.floor(1000 + Math.random() * 9000);
  
  return {
    username: `${adjective}_${noun}_${number}`,
    color: colors[Math.floor(Math.random() * colors.length)],
  };
};
