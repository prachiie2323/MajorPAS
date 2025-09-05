const express = require('express');
const router = express.Router();
const upload = require('./fileUploadConfig');
const mysql = require('mysql2');

const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'root1234',
  database: 'project_a'
});

db.connect(err => {
  if (err) throw err;
  console.log('Connected to MySQL (from uploadRoutes)');
});

const cpUpload = upload.fields([
  { name: 'pptFile', maxCount: 1 },
  { name: 'synopsisFile', maxCount: 1 },
  { name: 'reportFile', maxCount: 1 },
  { name: 'sourceCodeFile', maxCount: 1 },
  { name: 'videoFile', maxCount: 1 },
]);

router.post('/upload-files', cpUpload, (req, res) => {
  const { projectId, projectType } = req.body;
  const files = req.files;

  console.log('Request body:', req.body);
  console.log('Uploaded files:', files);

  if (!projectId || !projectType) {
    return res.status(400).send('Project ID and Project Type are required.');
  }

  const query = `
    INSERT INTO project_uploads
    (project_id, project_type, ppt_file, synopsis_file, report_file, source_code_file, video_file)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;

  db.query(query, [
    projectId,
    projectType,
    files?.pptFile?.[0]?.filename || null,
    files?.synopsisFile?.[0]?.filename || null,
    files?.reportFile?.[0]?.filename || null,
    files?.sourceCodeFile?.[0]?.filename || null,
    files?.videoFile?.[0]?.filename || null,
  ], (err) => {
    if (err) {
      console.error('Database error:', err);
      return res.status(500).send('Database error.');
    }
    res.status(200).send('Files uploaded successfully');
  });
});


module.exports = router;
