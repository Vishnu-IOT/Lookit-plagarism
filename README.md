# AI Plagiarism Checker

An AI-powered plagiarism detection system that identifies similar content across the web using semantic search. Unlike traditional plagiarism checkers that rely only on exact text matching, this project uses **Google Gemini Embeddings** and **Cosine Similarity** to detect both direct copies and paraphrased content.

---

## 🚀 Features

- Semantic plagiarism detection using Google Gemini Embeddings
- Google Search integration using Serper API
- Automatic webpage content scraping
- Cosine similarity-based content comparison
- Originality confidence score
- Content classification
  - Original
  - Partially Original
  - Potential Duplicate

---

## 🛠 Tech Stack

### Frontend

- React.js
- Axios
- CSS3

### Backend

- Node.js
- Express.js
- Axios
- Cheerio
- dotenv

### AI & APIs

- Google Gemini Embeddings API
- Serper Google Search API
- cld3 Language Detection

---

## ⚙️ Installation

### Clone Repository

```bash
git clone https://github.com/yourusername/plagiarism-checker.git

cd plagiarism-checker
```

---

### Backend

```bash
cd server

npm install
```

Create `.env`

```env
PORT=5001

SERPER_API_KEY=YOUR_SERPER_API_KEY

GEMINI_API_KEY=YOUR_GEMINI_API_KEY

```

Start server

```bash
node index.js
```

---


## 🔄 Workflow

```
User Input
      │
      ▼
Split Content into Sentences
      │
      ▼
Language Detection
      │
      ▼
Google Search (Serper API)
      │
      ▼
Collect Search Results
      │
      ▼
Scrape Website Content
      │
      ▼
Generate Gemini Embeddings
      │
      ▼
Generate Embedding for Original Content
      │
      ▼
Cosine Similarity Calculation
      │
      ▼
Similarity Analysis
      │
      ▼
Generate Report
```

---

## 🧠 How It Works

### Step 1

User enters content.

### Step 2

The backend detects the language.

### Step 3

Content is split into multiple sentences.

### Step 4

Each sentence is searched using the Serper API.

### Step 5

Relevant webpages are scraped using Cheerio.

### Step 6

Google Gemini Embedding Model converts both the original content and scraped content into embedding vectors.

### Step 7

Cosine Similarity compares the semantic similarity between vectors.

### Step 8

The highest and average similarity scores are calculated.

### Step 9

The system classifies the content as:

- Original
- Partially Original
- Potential Duplicate

---

## 📊 API Response Example

```json
{
    "success": true,
    "contentStatus": "POTENTIAL_DUPLICATE",
    "contentVerification": {
        "averageSimilarity": 45.37,
        "maxSimilarity": 60.25,
        "resultCount": 10
    },
    "recommendation": {
        "confidence": 54.63,
        "isPotentiallyDuplicate": true
    }
}
```

---

## 📈 Similarity Classification

| Similarity | Status |
|------------|------------------------|
| 0 - 30% | Original |
| 31 - 60% | Partially Original |
| Above 60% | Potential Duplicate |

---

## 🔐 Security

- JWT Authentication
- Protected API Routes
- Environment Variables
- API Key Protection
  
---

## 📦 Main Dependencies

```
express
axios
cheerio
jsonwebtoken
dotenv
cors
cld3-asm
@google/genai
```

---

## 📚 Future Improvements

- PDF plagiarism detection
- DOCX support
- Batch content verification
- User dashboard
- Downloadable PDF reports
- AI-powered plagiarism explanation
- Historical scan reports
- Multi-language plagiarism detection
- Cloud deployment

---

## 👨‍💻 Author

**Vishnu Varatharaj**

Full Stack Web Developer

Tech Stack

- React.js
- Node.js
- Express.js
- MySQL
- MongoDB
- Gemini AI
- REST APIs

---

## 📄 License

This project is licensed under the MIT License.
