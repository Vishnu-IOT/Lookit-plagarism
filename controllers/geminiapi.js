const axios = require('axios');
const cheerio = require('cheerio');
const detector = require("cld3-asm");
const dotenv = require('dotenv');
const { GoogleGenAI } = require('@google/genai');
dotenv.config();

const genAI = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

function cosineSimilarity(vecA, vecB) {
    if (vecA.length !== vecB.length) {
        throw new Error("Vectors must have the same dimensions");
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];
        normA += vecA[i] * vecA[i];
        normB += vecB[i] * vecB[i];
    }

    normA = Math.sqrt(normA);
    normB = Math.sqrt(normB);

    if (normA === 0 || normB === 0) {
        return 0;
    }

    return dotProduct / (normA * normB);
}

async function generateEmbedding(text) {
    try {
        // Limit text to avoid token limits (max 2000 chars per embedding)
        const limitedText = text.substring(0, 2000);

        const response = await genAI.models.embedContent({
            model: "gemini-embedding-001",
            contents: limitedText
        });
        return response.embeddings[0].values;
    } catch (error) {
        console.error("Error generating embedding:", error);
        throw new Error("Failed to generate embedding");
    }
}

async function scrapeUrlContent(url, timeout = 10000) {
    try {
        const response = await axios.get(url, {
            timeout: timeout,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            },
            maxRedirects: 5
        });

        const $ = cheerio.load(response.data);

        // Remove scripts and styles
        $('script').remove();
        $('style').remove();
        $('iframe').remove();
        $('nav').remove();
        $('footer').remove();

        // Extract main content
        let text = '';

        // Try to find main article content
        const mainSelectors = [
            'article',
            'main',
            '[role="main"]',
            '.post-content',
            '.article-content',
            '.content',
            'body'
        ];

        for (const selector of mainSelectors) {
            const element = $(selector);
            if (element.length > 0) {
                text = element.text();
                if (text.length > 100) break;
            }
        }

        // Fallback to body if still not enough text
        if (text.length < 100) {
            text = $('body').text();
        }

        // Clean up whitespace
        text = text
            .replace(/\s+/g, ' ')
            .replace(/\n+/g, ' ')
            .trim();

        return text;

    } catch (error) {
        console.error(`✗ Error scraping ${url}:`, error.message);
        return ''; // Return empty string if scraping fails
    }
}

async function getSerperData(givendata, language = "en") {
    try {
        // Preprocess data
        const newdata = givendata
            .replace(/\r\n/g, "\n")
            .replace(/\n+/g, " ")
            .split(/(?<=[.!?।])\s+/);

        // Detect language
        let gl = "us";
        let hl = "en";

        const detectors = await detector.loadModule();
        const result = await detectors.create().findLanguage(givendata);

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

        const response = await axios.request(config);
        return response.data;
    } catch (error) {
        console.error("Serper API Error:", error);
        throw new Error("Failed to fetch Serper data");
    }
}

async function searchContentWithGeminiVector(originalContent, serperResults) {
    try {
        // Check if organic results exist
        if (!serperResults.organic || serperResults.organic.length === 0) {
            return {
                success: true,
                message: "No similar content found - Content is ORIGINAL",
                contentVerification: {
                    hasSimilarContent: false,
                    averageSimilarity: 0,
                    maxSimilarity: 0,
                    resultCount: 0,
                    highSimilarityCount: 0,
                    threshold: 30
                },
                similarityResults: [],
                topMatches: [],
                recommendation: {
                    isOriginal: true,
                    isPartiallyOriginal: false,
                    isPotentiallyDuplicate: false,
                    confidence: 100
                }
            };
        }

        // Generate embedding for original content
        const contentEmbedding = await generateEmbedding(originalContent);

        // Process each organic result - scrape and calculate similarity
        const similarityResults = await Promise.all(
            serperResults.organic.map(async (result, index) => {
                try {
                    // Scrape full content from URL
                    const scrapedContent = await scrapeUrlContent(result.link);

                    if (!scrapedContent || scrapedContent.length === 0) {
                        return {
                            index: index + 1,
                            url: result.link,
                            title: result.title,
                            snippet: result.snippet,
                            scrapedContentLength: 0,
                            similarity: 0,
                            position: result.position || index + 1,
                            error: "Failed to scrape content"
                        };
                    }

                    // Generate embedding from scraped content
                    const resultEmbedding = await generateEmbedding(scrapedContent);

                    // Calculate similarity score
                    const similarity = cosineSimilarity(contentEmbedding, resultEmbedding);

                    return {
                        index: index + 1,
                        url: result.link,
                        title: result.title,
                        snippet: result.snippet,
                        scrapedContentLength: scrapedContent.length,
                        scrapedContent: scrapedContent.substring(0, 200) + '...', // First 200 chars
                        similarity: parseFloat((similarity * 100).toFixed(2)),
                        position: result.position || index + 1
                    };
                } catch (error) {
                    console.error(`Error processing result ${index}:`, error);
                    return {
                        index: index + 1,
                        url: result.link,
                        title: result.title,
                        snippet: result.snippet,
                        similarity: 0,
                        position: result.position || index + 1,
                        error: error.message
                    };
                }
            })
        );

        // Calculate average and maximum similarity
        const validSimilarities = similarityResults
            .map(r => r.similarity)
            .filter(s => typeof s === 'number' && !isNaN(s));

        const averageSimilarity = validSimilarities.length > 0
            ? parseFloat((validSimilarities.reduce((a, b) => a + b, 0) / validSimilarities.length).toFixed(2))
            : 0;

        const maxSimilarity = validSimilarities.length > 0
            ? Math.max(...validSimilarities)
            : 0;

        // Sort by similarity descending
        const sortedResults = similarityResults.sort((a, b) => (b.similarity || 0) - (a.similarity || 0));

        // Determine if content has similar matches (threshold: 30%)
        const hasSimilarContent = maxSimilarity >= 30;

        // Filter high similarity matches (> 50%)
        const highSimilarityMatches = sortedResults.filter(r => r.similarity > 50);

        return {
            success: true,
            message: "Content verification completed with scraped data",
            contentVerification: {
                hasSimilarContent,
                averageSimilarity,
                maxSimilarity,
                resultCount: serperResults.organic.length,
                highSimilarityCount: highSimilarityMatches.length,
                threshold: 30
            },
            similarityResults: sortedResults,
            topMatches: sortedResults.slice(0, 5),
            recommendation: {
                isOriginal: maxSimilarity < 30,
                isPartiallyOriginal: maxSimilarity >= 30 && maxSimilarity < 60,
                isPotentiallyDuplicate: maxSimilarity >= 60,
                confidence: parseFloat(((1 - (averageSimilarity / 100)) * 100).toFixed(2))
            }
        };
    } catch (error) {
        console.error("Gemini Vector Search Error:", error);
        throw new Error("Failed to perform vector similarity search");
    }
}

async function verifyBatchContent(req, res) {
    try {
        const { contentList } = req.body;

        // contentList is a single string, not an array
        if (!contentList || typeof contentList !== 'string' || contentList.trim().length === 0) {
            return res.status(400).json({
                success: false,
                error: "contentList must be a non-empty string"
            });
        }

        try {
            const serperResults = await getSerperData(contentList);
            const vectorResults = await searchContentWithGeminiVector(contentList, serperResults);

            const result = {
                success: true,
                contentLength: contentList.length,
                contentVerification: vectorResults.contentVerification,
                topMatches: vectorResults.topMatches,
                recommendation: vectorResults.recommendation,
                contentStatus: vectorResults.recommendation.isOriginal ? "ORIGINAL" :
                    vectorResults.recommendation.isPartiallyOriginal ? "PARTIALLY_ORIGINAL" :
                        "POTENTIAL_DUPLICATE",
                scrapingMetadata: {
                    urlsScraped: vectorResults.similarityResults?.length || 0,
                    successfulScrapes: vectorResults.similarityResults?.filter(r => !r.error).length || 0,
                    failedScrapes: vectorResults.similarityResults?.filter(r => r.error).length || 0
                },
                timestamp: new Date().toISOString()
            };

            console.log("========================================");
            console.log(`✅ Result: ${result.contentStatus}`);
            console.log(`📊 Confidence: ${vectorResults.recommendation.confidence}%`);
            console.log("========================================\n");

            return res.status(200).json(result);
        } catch (error) {
            console.error("❌ Verification Error:", error);
            return res.status(500).json({
                success: false,
                error: error.message || "Content verification failed"
            });
        }
    } catch (error) {
        console.error("Batch Verification Error:", error);
        return res.status(500).json({
            success: false,
            error: error.message || "Batch verification failed"
        });
    }
}

module.exports = {
    getSerperData,
    searchContentWithGeminiVector,
    generateEmbedding,
    cosineSimilarity,
    scrapeUrlContent,
    verifyBatchContent
};