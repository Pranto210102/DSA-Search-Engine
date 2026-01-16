import puppeteer from "puppeteer";
import fsPromises from "fs/promises";

async function scrapeLeetcodeProblems() {
    const browser = await puppeteer.launch({
        headless: false,
        defaultViewport: null,
        args: ["--disable-blink-features = AutomationControlled"],
    });

    const page = await browser.newPage();
    
    await page.setUserAgent(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" + 
        "AppleWebKit/537.36 (KHTML, like Gecko)" + 
        "Chrome/120 Safari/537.36"
    )

    await page.goto("https://leetcode.com/problemset/", {
        waitUntil: "domcontentloaded"
    });

    const ProblemSelector = ".group.flex.flex-col.rounded-\\[8px\\].duration-300";

    let data = [];
    let prevCount = 0;
    const TARGET = 500;

    while(prevCount < TARGET) {
        await page.evaluate((sel) => {
            const curProblemsOnPage = document.querySelectorAll(sel);

            if(curProblemsOnPage.length) {
                curProblemsOnPage[curProblemsOnPage.length - 1].scrollIntoView({
                    behavior: "smooth",
                    block: "end",
                });
            }

        }, ProblemSelector);
        
    await page.waitForFunction(
        (sel, prev) =>
            document.querySelectorAll(sel).length > prev,
            {},
            ProblemSelector,
            prevCount
    );

    data = await page.evaluate((sel) => {
        const nodes = Array.from(document.querySelectorAll(sel));

        return nodes.map((el) => ({
            title: el.querySelector(".ellipsis.line-clamp-1")
                   ?.textContent.trim().split(". ")[1],
             url: el.href,
        }));
    }, ProblemSelector);

    prevCount = data.length;

    }

    const ProblemsWithDescription = [];
    for(let i = 0; i < data.length; i++) {
        const {title, url} = data[i];

        const problemPage = await browser.newPage();

        try {
            await problemPage.goto(url);
            let description = await problemPage.evaluate(() => {
               const descriptionDiv = document.querySelector(
                'div.elfjS[data-track-load="description_content"]'
                );

                const paragraphs = descriptionDiv.querySelectorAll("p");

                let collectedDescription = [];
                for(const p of paragraphs) {
                    if(p.innerHTML.trim() === "&nbsp;") break;
                    collectedDescription.push(p.textContent.trim());
                }

                return collectedDescription.filter((text) => text.length > 0).join("\n"); 
            });  

            ProblemsWithDescription.push({
                title,
                url,
                description,
            });
        } catch (error) {
            console.error(`Failed to scrape problem at ${url}:`, error);
        } finally {
            await problemPage.close();
        }
    }

    // console.log(ProblemsWithDescription);

    await fsPromises.mkdir("leetcode_problems", { recursive: true });

    await fsPromises.writeFile(
        "leetcode_problems/problems.json",
        JSON.stringify(ProblemsWithDescription, null, 2)
    );

    await browser.close();
    
}

async function scrapeCSESProblems() {
    const browser = await puppeteer.launch({
        headless: false,
        defaultViewport: null,
        args: ["--disable-blink-features = AutomationControlled"],
    });
    const page = await browser.newPage();

    await page.setUserAgent(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" + 
        "AppleWebKit/537.36 (KHTML, like Gecko)" + 
        "Chrome/120 Safari/537.36"
    )
    await page.goto("https://cses.fi/problemset/", {
        waitUntil: "domcontentloaded"
    });

    const problems = await page.evaluate(() =>{
        const data = [];
        const lists = document.querySelectorAll("ul.task-list");

        lists.forEach((ul => {
            const links = ul.querySelectorAll("li a");
            links.forEach((a => {
                const href = a.getAttribute("href");
                if(!href.startsWith("/problemset/task/")) return;

                data.push({
                    title: a.innerText.trim(),
                    url: "https://cses.fi" + href,
                });
            }));
        }));

        return data;
    });


    const ProblemsWithDescription = [];
    for(let i = 0; i < problems.length; i++) {
        const {title, url} = problems[i];

        const problemPage = await browser.newPage();

        try {
            await problemPage.goto(url, { waitUntil: "domcontentloaded" });
            let description = await problemPage.evaluate(() => {
               const container = document.querySelector("div.md p");

               return container ? container.innerText.trim() : "";
            });  

            ProblemsWithDescription.push({
                title,
                url,
                description,
            });
        } catch (error) {
            console.error(`Failed to scrape problem at ${url}:`, error);
        } finally {
            await problemPage.close();
        }
    }

    //console.log(ProblemsWithDescription);

    await fsPromises.writeFile(
        "Scrape_Problems/CSES_problems.json",
        JSON.stringify(ProblemsWithDescription, null, 2)
    );

    await browser.close();
}

// scrapeCSESProblems();

scrapeLeetcodeProblems();