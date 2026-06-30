const axios = require('axios');
const detector = require("cld3-asm");
const dotenv = require('dotenv');
dotenv.config();

async function getSerperData(req, res) {

    const { contentList } = req.body;

    const newdata = contentList
        .replace(/\r\n/g, "\n")
        .replace(/\n+/g, " ")
        .split(/(?<=[.!?।])\s+/);

    let gl = "us";
    let hl = "en";

    const detectors = await detector.loadModule();
    const result = await detectors.create().findLanguage(contentList);

    if (result.language === "ta") {
        gl = "in";
        hl = "ta";
    }

    let data = JSON.stringify({
        "q": newdata,
        "gl": gl,
        "hl": hl,
        "autocorrect": true,
    });

    let config = {
        method: 'post',
        maxBodyLength: Infinity,
        url: 'https://google.serper.dev/search',
        headers: {
            'X-API-KEY': process.env.SERPER_API_KEY,
            'Content-Type': 'application/json'
        },
        data: data
    };

    try {
        const response = await axios.request(config);
        // console.log(JSON.stringify(response.data));
        return res.status(200).json(response.data);
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({ error: 'An error occurred while fetching Serper data' });
    }
}


module.exports = {
    getSerperData
};