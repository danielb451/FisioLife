const router = require('express').Router();
const axios = require('axios');
const pool = require('../config/db');
const VERSION = '20260923_pelvi_integration';
router.get('/status', async (req,res) => {
  const status={database:false,schema:false,ollama:false,textModel:false,visionModel:false};
  await Promise.allSettled([
    (async()=>{
      await pool.query('SELECT 1');status.database=true;
      const [rows]=await pool.execute('SELECT version FROM schema_migrations WHERE version=?',[VERSION]);status.schema=rows.length>0;
    })(),
    (async()=>{
      const url=new URL('/api/tags',process.env.OLLAMA_URL||'http://localhost:11434');
      const {data}=await axios.get(url.toString(),{timeout:3000});status.ollama=true;
      const names=(data.models||[]).map(m=>m.name);
      const has=name=>names.some(n=>n===name||n===name+':latest');
      status.textModel=has(process.env.OLLAMA_MODEL_TEXT||'llama3.2');
      status.visionModel=has(process.env.OLLAMA_MODEL_VISION||'llava');
    })()
  ]);
  res.json(status);
});
module.exports=router;
