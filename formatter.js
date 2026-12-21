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

function formatBaseons(text, options) {
    return alignBlockDirectives(beautifyHtml(text, options));
}

module.exports = { formatBaseons };
