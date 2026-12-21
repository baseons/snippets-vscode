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
const forConditionLessThanPlaceholder = '__BASEONS_FOR_CONDITION_LT__';

function protectForConditionComparisons(text) {
    return text.split('\n').map(line => {
        const directive = line.match(/^(\s*@for\b\s*\()/i);
        if (!directive) return line;

        const openingParen = directive[0].lastIndexOf('(');
        let depth = 0;
        let quote = null;
        let closingParen = -1;

        for (let index = openingParen; index < line.length; index++) {
            const char = line[index];
            if (quote) {
                if (char === '\\') {
                    index++;
                } else if (char === quote) {
                    quote = null;
                }
                continue;
            }
            if (char === "'" || char === '"' || char === '`') {
                quote = char;
            } else if (char === '(') {
                depth++;
            } else if (char === ')' && --depth === 0) {
                closingParen = index;
                break;
            }
        }

        if (closingParen < 0) return line;
        return line.slice(0, openingParen)
            + line.slice(openingParen, closingParen + 1)
                .replaceAll('<', forConditionLessThanPlaceholder)
            + line.slice(closingParen + 1);
    }).join('\n');
}

function hasInlineDirectivePair(line, openingName) {
    const ending = blockEndings[openingName];
    if (!ending) return false;

    const directiveNames = [...line.matchAll(/@([A-Za-z]+)/g)]
        .map(match => match[1].toLowerCase());
    let depth = 0;
    for (const name of directiveNames) {
        if (name === openingName) {
            depth++;
        } else if (name === ending && depth > 0) {
            depth--;
            if (depth === 0) return true;
        }
    }
    return false;
}

function indentDirectiveBlocks(text, options) {
    const indentSize = Number(options?.indent_size) || 4;
    const indentChar = options?.indent_char || ' ';
    const unit = indentChar === '\t' ? '\t' : indentChar.repeat(indentSize);
    const stack = [];
    let lastClosedIndent = null;
    let phpIndentation = null;

    const lines = text.split('\n').flatMap(line => {
        const directive = line.match(/^(\s*)@for\b\s*\(/i);
        if (!directive) return [line];

        const openingParen = directive[0].lastIndexOf('(');
        let depth = 0;
        let quote = null;
        let closingParen = -1;

        for (let index = openingParen; index < line.length; index++) {
            const char = line[index];
            if (quote) {
                if (char === '\\') {
                    index++;
                } else if (char === quote) {
                    quote = null;
                }
                continue;
            }
            if (char === "'" || char === '"' || char === '`') {
                quote = char;
            } else if (char === '(') {
                depth++;
            } else if (char === ')' && --depth === 0) {
                closingParen = index;
                break;
            }
        }

        if (closingParen < 0 || !line.slice(closingParen + 1).trim()) return [line];

        const indentation = line.match(/^(\s*)/)[1];
        return [
            line.slice(0, closingParen + 1).trimEnd(),
            indentation + line.slice(closingParen + 1).trimStart()
        ];
    });

    return lines.map(line => {
        const directive = line.match(/^(\s*)@([A-Za-z]+)\b/);
        if (!directive) {
            if (!stack.length || !line.trim()) return line;
            const indentation = line.match(/^(\s*)/)[1];
            if (phpIndentation && indentation.startsWith(phpIndentation.original)) {
                return phpIndentation.formatted
                    + indentation.slice(phpIndentation.original.length)
                    + line.slice(indentation.length);
            }
            const blockIndentation = stack.at(-1).indentation + unit;
            if (indentation.length >= blockIndentation.length) return line;
            return blockIndentation + line.slice(indentation.length);
        }

        const [, indentation, name] = directive;
        const normalizedName = name.toLowerCase();

        if (blockEndings[normalizedName] && hasInlineDirectivePair(line, normalizedName)) {
            if (stack.length) {
                const blockIndentation = stack.at(-1).indentation + unit;
                return blockIndentation + line.slice(indentation.length);
            }
            return indentation + line.slice(indentation.length);
        }

        if (normalizedName === 'php') {
            if (!stack.length) return line;
            const blockIndentation = stack.at(-1).indentation + unit;
            phpIndentation = { original: indentation, formatted: blockIndentation };
            return blockIndentation + line.slice(indentation.length);
        }

        if (normalizedName === 'endphp') {
            if (!stack.length) {
                phpIndentation = null;
                return line;
            }
            const blockIndentation = stack.at(-1).indentation + unit;
            phpIndentation = null;
            return blockIndentation + line.slice(indentation.length);
        }

        if (normalizedName === 'else' || normalizedName === 'elseif') {
            const opening = stack.at(-1);
            if (opening?.name === 'if') {
                return opening.indentation + line.slice(indentation.length);
            }
            return line;
        }

        const opener = blockOpeners[normalizedName];
        if (opener && stack.at(-1)?.name === opener) {
            const opening = stack.pop();
            lastClosedIndent = opening.indentation;
            return opening.indentation + line.slice(indentation.length);
        }

        if (blockEndings[normalizedName] && normalizedName !== 'php') {
            let openingIndent = stack.length
                ? stack.at(-1).indentation + unit
                : indentation;
            if (!stack.length && lastClosedIndent !== null
                && indentation.length > lastClosedIndent.length) {
                openingIndent = lastClosedIndent;
            }
            stack.push({ name: normalizedName, indentation: openingIndent });
            return openingIndent + line.slice(indentation.length);
        }

        if (stack.length) {
            const blockIndentation = stack.at(-1).indentation + unit;
            return blockIndentation + line.slice(indentation.length);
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
    const protectedText = protectForConditionComparisons(text);
    const beautified = beautifyHtml(protectedText, options)
        .replaceAll(forConditionLessThanPlaceholder, '<');
    return indentDirectiveBlocks(indentPhpBlocks(beautified, options), options);
}

module.exports = { formatBaseons };
