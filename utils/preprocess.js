import sw from 'stopword';

export default function preprocessText(text) {
    let t = text
        .toLowerCase()
        .replace('/[^a-zA-Z0-9\s]/g', " ");

    let words = t.split(/\s+/);
    words = sw.removeStopwords(words);
    words = words.filter(word => word.length > 2);
    words = words.filter(word => !/\d/.test(word));

    return words.join(' ');
    
}