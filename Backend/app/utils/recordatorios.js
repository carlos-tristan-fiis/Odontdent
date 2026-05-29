import fs from "fs";

const FILE_PATH = "./recordatorios.json";

export const cargarRecordatorios = () => {
  if (!fs.existsSync(FILE_PATH)) {
    fs.writeFileSync(FILE_PATH, JSON.stringify({ "24h": [], "2h": [] }, null, 2));
  }
  const data = fs.readFileSync(FILE_PATH);
  return JSON.parse(data);
};

export const guardarRecordatorios = (data) => {
  fs.writeFileSync(FILE_PATH, JSON.stringify(data, null, 2));
};
