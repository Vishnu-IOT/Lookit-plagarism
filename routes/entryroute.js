const express = require("express");
const { getSerperData } = require("../controllers/serper");
const { verifyBatchContent } = require("../controllers/geminiapi");
const router = express.Router();

router.post('/serper', getSerperData);
router.post('/serper-api', verifyBatchContent);

module.exports = router;