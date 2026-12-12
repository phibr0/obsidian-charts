import { Editor, Notice } from 'obsidian';
import { Extractor } from "markdown-tables-to-json";
import type { DataField } from 'src/constants/settingsConstants';

export async function chartFromTable(editor: Editor, layout: 'columns' | 'rows') {
    const {labels, dataFields} = generateTableData(editor.getSelection(), layout);
    const chart = `\`\`\`chart
type: bar
labels: ${JSON.stringify(labels)}
series:
${dataFields
    .map((data) => `  - title: ${data.dataTitle}\n    data: [${data.data}]`)
    .join("\n")}
width: 80%
beginAtZero: true
\`\`\``;

    editor.replaceSelection(chart);
}

export function generateTableData(table: string, layout: 'columns' | 'rows', selected?: string[]) {
    let fields: string[][];
    try {
        fields = Extractor.extractTable(table, layout, false);
        if (!fields || fields.length < 2) throw new Error('Expected a table with at least one series');
    } catch (error) {
        new Notice('Table malformed')
        throw error;
    }
    // Object keys would collapse repeated labels and sort integer-like labels.
    const labels = fields[0].slice(1);
    let dataFields: DataField[] = fields.slice(1).map(([dataTitle, ...data]) => ({ dataTitle, data }));

    if(selected) {
        dataFields = dataFields.filter(value => selected.contains(value.dataTitle));
    }

    return {labels, dataFields};
}