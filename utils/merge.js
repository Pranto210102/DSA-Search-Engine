import fsPromises from 'fs/promises';
import path from 'path';
import sw from 'stopword';


async function mergeProblemData() {
    const CSESPath = path.resolve("./Scrape_Problems/CSES_problems.json");
    const LeetCodePath = path.resolve("./Scrape_Problems/LeetCode_problems.json");

    const CSESData = JSON.parse(
        await fsPromises.readFile(CSESPath, 'utf-8')
    );

    const LeetCodeData = JSON.parse(
        await fsPromises.readFile(LeetCodePath, 'utf-8')
    );

    const taggedCSES = CSESData.map(problem => ({
        ...problem,
        source: "CSES"
    }));
    
    const taggedLeetCode = LeetCodeData.map(problem => ({
        ...problem,
        source: "LeetCode"
    }));

    let combinedData = [...taggedCSES, ...taggedLeetCode];

    await fsPromises.mkdir("./corpus", { recursive: true });

    await fsPromises.writeFile(
        path.resolve("./corpus/problems.json"),
        JSON.stringify(combinedData, null, 2),
        'utf-8'
    );
}



mergeProblemData();
