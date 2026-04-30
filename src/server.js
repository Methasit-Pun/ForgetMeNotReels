require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const playlistRouter = require('./routes/playlist');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

app.use('/api', playlistRouter);

app.listen(PORT, () => {
  console.log(`ForgetMeNotReels running at http://localhost:${PORT}`);
});
