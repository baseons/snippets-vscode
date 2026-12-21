const beautifyHtml = require('js-beautify').html;

const blockEndings = {
    if: 'endif',
    foreach: 'endforeach',
    for: 'endfor',
    while: 'endwhile',
    section: 'endsection',
    php: 'endphp'
};

const blockOpeners = Object.fromEntries(
    Object.entries(blockEndings).map(([opener, ending]) => [ending, opener])
);

function alignBlockDirectives(text) {
    const stack = [];

    return text.split('\n').map(line => {
        const directive = line.match(/^(\s*)@([A-Za-z]+)\b/);
        if (!directive) return line;

        const [, indentation, name] = directive;
        const normalizedName = name.toLowerCase();
        const opener = blockOpeners[normalizedName];

        if (opener && stack.at(-1)?.name === opener) {
            const opening = stack.pop();
            return opening.indentation + line.slice(indentation.length);
        }

        if ((normalizedName === 'else' || normalizedName === 'elseif')
            && stack.at(-1)?.name === 'if') {
            const opening = stack.at(-1);
            return opening.indentation + line.slice(indentation.length);
        }

        if (blockEndings[normalizedName]) {
            stack.push({ name: normalizedName, indentation });
        }

        return line;
    }).join('\n');
}

function countPhpBraces(line) {
    let braces = 0;
    let quote = null;
    let inLineComment = false;
    let inBlockComment = false;

    for (let index = 0; index < line.length; index++) {
        const char = line[index];
        const next = line[index + 1];

        if (inLineComment) break;
        if (inBlockComment) {
            if (char === '*' && next === '/') {
                inBlockComment = false;
                index++;
            }
            continue;
        }
        if (quote) {
            if (char === '\\') {
                index++;
            } else if (char === quote) {
                quote = null;
            }
            continue;
        }
        if (char === '/' && next === '/') {
            break;
        }
        if (char === '/' && next === '*') {
            inBlockComment = true;
            index++;
            continue;
        }
        if (char === '#' ) {
            break;
        }
        if (char === "'" || char === '"' || char === '`') {
            quote = char;
            continue;
        }
        if (char === '{') braces++;
        if (char === '}') braces--;
    }

    return braces;
}

function indentPhpBlocks(text, options) {
    const indentSize = Number(options?.indent_size) || 4;
    const indentChar = options?.indent_char || ' ';
    const unit = indentChar === '\t' ? '\t' : indentChar.repeat(indentSize);
    const lines = text.split('\n');
    let phpDepth = null;
    let braceDepth = 0;

    for (let index = 0; index < lines.length; index++) {
        const opening = lines[index].match(/^(\s*)@php\b/i);
        if (opening) {
            phpDepth = index;
            braceDepth = 0;
            lines[index] = opening[1] + lines[index].trimStart();
            continue;
        }

        const closing = lines[index].match(/^(\s*)@endphp\b/i);
        if (closing) {
            if (phpDepth !== null) {
                lines[index] = lines[phpDepth].match(/^(\s*)/)[1] + lines[index].trimStart();
                phpDepth = null;
                braceDepth = 0;
            }
            continue;
        }

        if (phpDepth === null) continue;

        if (!lines[index].trim()) continue;

        const openingIndent = lines[phpDepth].match(/^(\s*)/)[1];
        const trimmed = lines[index].trimStart();
        const startsWithClosingBrace = trimmed.startsWith('}');
        const lineIndentDepth = braceDepth - (startsWithClosingBrace ? 1 : 0);
        lines[index] = openingIndent + unit + unit.repeat(Math.max(0, lineIndentDepth)) + trimmed;
        braceDepth = Math.max(0, braceDepth + countPhpBraces(trimmed));
    }

    return lines.join('\n');
}

function formatBaseons(text, options) {
    const beautified = beautifyHtml(text, options);
    return alignBlockDirectives(indentPhpBlocks(beautified, options));
}

module.exports = { formatBaseons };
