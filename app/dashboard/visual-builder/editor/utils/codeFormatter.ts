// Utility functions for code formatting
import prettier from "prettier/standalone";
import parserHtml from "prettier/parser-html";
import parserCss from "prettier/parser-postcss";
import parserBabel from "prettier/parser-babel";

const prettierOptions = {
    printWidth: 80,
    tabWidth: 2,
    useTabs: false,
    semi: true,
    singleQuote: false,
    trailingComma: "es5" as const,
    arrowParens: "always" as const,
};

export async function formatHTML(code: string): Promise<string> {
    try {
        return await prettier.format(code, {
            ...prettierOptions,
            parser: "html",
            plugins: [parserHtml],
        });
    } catch (error) {
        console.warn("HTML formatting failed:", error);
        return code;
    }
}

export async function formatCSS(code: string): Promise<string> {
    try {
        return await prettier.format(code, {
            ...prettierOptions,
            parser: "css",
            plugins: [parserCss],
        });
    } catch (error) {
        console.warn("CSS formatting failed:", error);
        return code;
    }
}

export async function formatJavaScript(code: string): Promise<string> {
    try {
        // Try formatting with babel parser first (handles modern JS)
        return await prettier.format(code, {
            printWidth: 100,
            tabWidth: 2,
            useTabs: false,
            semi: true,
            singleQuote: false,
            trailingComma: "es5" as const,
            arrowParens: "always" as const,
            bracketSpacing: true,
            jsxBracketSameLine: false,
            parser: "babel",
            plugins: [parserBabel],
        });
    } catch (babelError) {
        // If babel fails, try with espree (more lenient)
        try {
            return await prettier.format(code, {
                printWidth: 100,
                tabWidth: 2,
                useTabs: false,
                semi: true,
                singleQuote: false,
                trailingComma: "es5" as const,
                arrowParens: "always" as const,
                bracketSpacing: true,
                parser: "espree",
                plugins: [parserBabel],
            });
        } catch (espreeError) {
            // If both fail, return original code but log warnings
            console.warn(
                "JavaScript formatting failed with both babel and espree:",
                babelError
            );
            return code;
        }
    }
}

export async function formatAllCode(
    html: string,
    css: string,
    js: string
): Promise<{
    html: string;
    css: string;
    js: string;
}> {
    const [formattedHtml, formattedCss, formattedJs] = await Promise.all([
        formatHTML(html),
        formatCSS(css),
        formatJavaScript(js),
    ]);

    return {
        html: formattedHtml,
        css: formattedCss,
        js: formattedJs,
    };
}
