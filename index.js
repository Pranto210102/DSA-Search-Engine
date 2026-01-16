import express from 'express';
import fsPromises from 'fs/promises';
import preprocessText from './utils/preprocess.js';
import natural from "natural";

const TfIdf = natural.TfIdf;
const tfidf = new TfIdf();

let docVectors = [];
let docMagnitudes = [];
let invertedIndex = new Map();


const app = express();
app.use(express.static("."));
const PORT = process.env.PORT || 3000;

app.use(express.json());

let problems = [];

async function loadProblems() {
    const data = await fsPromises.readFile('./corpus/problems.json', 'utf-8');

    problems = JSON.parse(data);

    problems = problems.map(p => ({
        ...p,
        processedText: preprocessText(
            `${p.title} ${p.title} ${p.description || ''}`
        )
    }));

    console.log("Loadered problems:", problems.length);

    // ---- Build TF-IDF model ----
    problems.forEach((p, idx) => {
        tfidf.addDocument(p.processedText, idx.toString());
    });

    console.log("TF-IDF model built. Documents:", tfidf.documents.length);

    problems.forEach((_, idx) => {
        const vector = {};
        let sumSquares = 0;

        tfidf.listTerms(idx).forEach(({ term, tfidf: weight }) => {
            vector[term] = weight;
            sumSquares += weight * weight;
        });

        docVectors[idx] = vector;
        docMagnitudes[idx] = Math.sqrt(sumSquares);
    });

    // ---- Build Inverted Index ----

    docVectors.forEach((vector, docId) => {
        Object.keys(vector).forEach(term => {
            if (!invertedIndex.has(term)) {
                invertedIndex.set(term, []);
            }
            invertedIndex.get(term).push(docId);
        });
    });

    console.log("Inverted index built. Terms:", invertedIndex.size);
}

function cosineSimilarity(queryVec, docVec, queryMag, docMag) {
    let dot = 0;

    for (const term in queryVec) {
        if (docVec[term]) {
            dot += queryVec[term] * docVec[term];
        }
    }

    return dot / ((queryMag * docMag) || 1);
}

async function main() {
    await loadProblems();

    app.post("/search", (req, res) => {
        const rawQuery = req.body.query;

        if (!rawQuery || typeof rawQuery !== "string") {
            return res.status(400).json({ error: "Invalid query" });
        }

        // ---- Preprocess Query ----
        const processedQuery = preprocessText(rawQuery);
        const tokens = processedQuery.split(" ").filter(Boolean);

        if (tokens.length === 0) {
            return res.json({ results: [] });
        }

        // ---- Step 1: Find candidate docs using inverted index ----
        const candidateSet = new Set();

        tokens.forEach(term => {
            if (invertedIndex.has(term)) {
                invertedIndex.get(term).forEach(docId => {
                    candidateSet.add(docId);
                });
            }
        });

        if (candidateSet.size === 0) {
            return res.json({ results: [] });
        }

        // ---- Step 2: Build Query TF-IDF vector ----
        const termFreq = {};
        tokens.forEach(t => termFreq[t] = (termFreq[t] || 0) + 1);

        const queryVector = {};
        let sumSquares = 0;
        const N = tokens.length;

        for (const term in termFreq) {
            const tf = termFreq[term] / N;
            const idf = tfidf.idf(term);
            const weight = tf * idf;

            queryVector[term] = weight;
            sumSquares += weight * weight;
        }

        const queryMagnitude = Math.sqrt(sumSquares);

        // ---- Step 3: Compute cosine similarity ----
        const scores = [];

        candidateSet.forEach(docId => {
            const score = cosineSimilarity(
                queryVector,
                docVectors[docId],
                queryMagnitude,
                docMagnitudes[docId]
            );

            if (score > 0) {
                scores.push({ docId, score });
            }
        });

        // ---- Step 4: Sort and return Top K ----
        scores.sort((a, b) => b.score - a.score);

        const topResults = scores.slice(0, 10).map(({ docId, score }) => {
            const p = problems[docId];
            return {
                title: p.title,
                url: p.url,
                source: p.source,
                score: score.toFixed(4)
            };
        });

        res.json({ results: topResults });
    });


    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
}

main();