const searchBtn = document.getElementById("searchBtn");
const queryInput = document.getElementById("queryInput");
const resultsDiv = document.getElementById("results");

searchBtn.addEventListener("click", async () => {
    const query = queryInput.value.trim();

    if (!query) return;

    resultsDiv.innerHTML = "Searching...";

    const response = await fetch("/search", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ query })
    });

    const data = await response.json();
    displayResults(data.results);
});

function displayResults(results) {
    if (!results.length) {
        resultsDiv.innerHTML = "<p>No results found.</p>";
        return;
    }

    resultsDiv.innerHTML = "";

    results.forEach((r, index) => {
        const div = document.createElement("div");
        div.className = "result-item";

       
        if (index === 0) {
            div.classList.add("top-result");
        }

        div.innerHTML = `
            <a href="${r.url}" target="_blank">${r.title}</a>
            <div class="source-tag">${r.source}</div>
        `;

        resultsDiv.appendChild(div);
    });
}
