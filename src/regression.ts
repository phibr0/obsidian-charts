import type { ChartDataset } from 'chart.js';
import { moment } from 'obsidian';

function numericValue(value: unknown): number {
    if (typeof value === 'number') return value;
    if (typeof value === 'string' && value.trim()) return Number(value);
    return NaN;
}

function fitLine(xs: number[], values: unknown[]): number[] | undefined {
    const points = xs.map((x, i) => ({ x, y: numericValue(values[i]) }))
        .filter(({ x, y }) => Number.isFinite(x) && Number.isFinite(y));
    if (points.length < 2) return;

    // Center the coordinates before multiplying, particularly for timestamps.
    const meanX = points.reduce((sum, p) => sum + p.x, 0) / points.length;
    const meanY = points.reduce((sum, p) => sum + p.y, 0) / points.length;
    let covariance = 0;
    let variance = 0;
    for (const { x, y } of points) {
        covariance += (x - meanX) * (y - meanY);
        variance += (x - meanX) ** 2;
    }
    if (variance === 0) return;

    const slope = covariance / variance;
    return xs.map(x => meanY + slope * (x - meanX));
}

export function appendBestFit(yaml: any, labels: (string | number)[], datasets: ChartDataset<'line'>[], colors: string[]) {
    if (yaml.type !== 'line' || yaml.bestFit !== true) return;
    const source = datasets[Number(yaml.bestFitNumber ?? 0)];
    if (!source) return;

    // Category labels such as weekdays correspond to evenly spaced positions.
    let xs = labels.map(numericValue);
    if (yaml.time) {
        // Obsidian's declarations expose Moment as a namespace via esModuleInterop.
        const parseDate = moment as unknown as typeof import('moment');
        xs = labels.map(label => parseDate(label).valueOf());
        if (!xs.every(Number.isFinite)) return;
    } else if (!xs.every(Number.isFinite)) {
        xs = labels.map((_, i) => i);
    }

    const data = fitLine(xs, source.data);
    if (!data) return;
    const color = colors[datasets.length % colors.length];
    datasets.push({
        label: yaml.bestFitTitle != null && yaml.bestFitTitle !== 'undefined'
            ? String(yaml.bestFitTitle) : 'Line of Best Fit',
        data,
        borderColor: color,
        backgroundColor: color,
        borderWidth: 1,
        fill: false,
    });
}
