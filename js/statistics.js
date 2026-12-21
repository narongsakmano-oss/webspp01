// =====================================================================
// Advanced Statistics & Anomaly Detection
// =====================================================================

const StatisticsEngine = {
  /**
   * Calculate basic statistics for numeric columns
   */
  calculateColumnStats(values) {
    const numbers = values
      .filter(v => typeof v === 'number' && !isNaN(v))
      .sort((a, b) => a - b);

    if (numbers.length === 0) {
      return null;
    }

    const count = numbers.length;
    const sum = numbers.reduce((a, b) => a + b, 0);
    const mean = sum / count;
    const median = this.getMedian(numbers);
    const min = Math.min(...numbers);
    const max = Math.max(...numbers);
    const range = max - min;
    const variance = numbers.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / count;
    const stdDev = Math.sqrt(variance);
    const q1 = this.getPercentile(numbers, 25);
    const q3 = this.getPercentile(numbers, 75);
    const iqr = q3 - q1;
    const skewness = this.calculateSkewness(numbers, mean, stdDev);
    const kurtosis = this.calculateKurtosis(numbers, mean, stdDev);

    return {
      count,
      sum,
      mean: parseFloat(mean.toFixed(2)),
      median: parseFloat(median.toFixed(2)),
      min: parseFloat(min.toFixed(2)),
      max: parseFloat(max.toFixed(2)),
      range: parseFloat(range.toFixed(2)),
      stdDev: parseFloat(stdDev.toFixed(2)),
      variance: parseFloat(variance.toFixed(2)),
      q1: parseFloat(q1.toFixed(2)),
      q3: parseFloat(q3.toFixed(2)),
      iqr: parseFloat(iqr.toFixed(2)),
      skewness: parseFloat(skewness.toFixed(2)),
      kurtosis: parseFloat(kurtosis.toFixed(2))
    };
  },

  /**
   * Get median value
   */
  getMedian(sortedArray) {
    const mid = Math.floor(sortedArray.length / 2);
    return sortedArray.length % 2 ? sortedArray[mid] : (sortedArray[mid - 1] + sortedArray[mid]) / 2;
  },

  /**
   * Get percentile value
   */
  getPercentile(sortedArray, percentile) {
    const index = (percentile / 100) * (sortedArray.length - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    const weight = index % 1;

    if (lower === upper) {
      return sortedArray[lower];
    }

    return sortedArray[lower] * (1 - weight) + sortedArray[upper] * weight;
  },

  /**
   * Calculate skewness
   */
  calculateSkewness(values, mean, stdDev) {
    if (stdDev === 0) return 0;
    const n = values.length;
    const m3 = values.reduce((sum, val) => sum + Math.pow(val - mean, 3), 0) / n;
    return m3 / Math.pow(stdDev, 3);
  },

  /**
   * Calculate kurtosis
   */
  calculateKurtosis(values, mean, stdDev) {
    if (stdDev === 0) return 0;
    const n = values.length;
    const m4 = values.reduce((sum, val) => sum + Math.pow(val - mean, 4), 0) / n;
    return (m4 / Math.pow(stdDev, 4)) - 3;
  },

  /**
   * Detect outliers using IQR method
   */
  detectOutliers(values) {
    const numbers = values.filter(v => typeof v === 'number' && !isNaN(v));
    if (numbers.length < 4) return [];

    const sorted = [...numbers].sort((a, b) => a - b);
    const q1 = this.getPercentile(sorted, 25);
    const q3 = this.getPercentile(sorted, 75);
    const iqr = q3 - q1;
    const lowerBound = q1 - 1.5 * iqr;
    const upperBound = q3 + 1.5 * iqr;

    return numbers
      .map((val, idx) => ({ value: val, index: idx, isOutlier: val < lowerBound || val > upperBound }))
      .filter(x => x.isOutlier);
  },

  /**
   * Calculate correlation between two columns
   */
  calculateCorrelation(col1, col2) {
    const values1 = col1.filter(v => typeof v === 'number' && !isNaN(v));
    const values2 = col2.filter(v => typeof v === 'number' && !isNaN(v));

    if (values1.length !== values2.length || values1.length < 2) {
      return null;
    }

    const mean1 = values1.reduce((a, b) => a + b) / values1.length;
    const mean2 = values2.reduce((a, b) => a + b) / values2.length;

    let numerator = 0;
    let sum1 = 0;
    let sum2 = 0;

    for (let i = 0; i < values1.length; i++) {
      const diff1 = values1[i] - mean1;
      const diff2 = values2[i] - mean2;
      numerator += diff1 * diff2;
      sum1 += diff1 * diff1;
      sum2 += diff2 * diff2;
    }

    const denominator = Math.sqrt(sum1 * sum2);
    if (denominator === 0) return null;

    return parseFloat((numerator / denominator).toFixed(3));
  },

  /**
   * Detect trend in time series
   */
  detectTrend(values) {
    const numbers = values.filter(v => typeof v === 'number' && !isNaN(v));
    if (numbers.length < 2) return null;

    // Simple linear regression
    const n = numbers.length;
    const x = Array.from({ length: n }, (_, i) => i);
    const xMean = (n - 1) / 2;
    const yMean = numbers.reduce((a, b) => a + b) / n;

    let numerator = 0;
    let denominator = 0;

    for (let i = 0; i < n; i++) {
      numerator += (x[i] - xMean) * (numbers[i] - yMean);
      denominator += Math.pow(x[i] - xMean, 2);
    }

    if (denominator === 0) return null;

    const slope = numerator / denominator;
    const growthRate = ((numbers[n - 1] - numbers[0]) / numbers[0] * 100).toFixed(1);

    return {
      slope: parseFloat(slope.toFixed(3)),
      trend: slope > 0 ? 'ขาขึ้น' : slope < 0 ? 'ขาลง' : 'ราบ',
      growthRate: parseFloat(growthRate),
      firstValue: numbers[0],
      lastValue: numbers[n - 1]
    };
  },

  /**
   * Generate anomaly alerts
   */
  generateAnomalyAlerts(analysisResult) {
    const alerts = [];

    // Check for high skewness (skewed distribution)
    if (analysisResult.columnStats) {
      Object.entries(analysisResult.columnStats).forEach(([col, stats]) => {
        if (stats && Math.abs(stats.skewness) > 1) {
          alerts.push({
            type: 'distribution',
            level: 'warning',
            message: `คอลัมน์ "${col}" มีการกระจายตัวที่ไม่สมดุล (Skewness: ${stats.skewness})`
          });
        }

        if (stats && stats.iqr > 0) {
          const outlierCount = this.detectOutliers(analysisResult.rows.map(r => r[col])).length;
          if (outlierCount > 0) {
            alerts.push({
              type: 'outlier',
              level: 'info',
              message: `พบค่าผิดปกติ ${outlierCount} รายการในคอลัมน์ "${col}"`
            });
          }
        }
      });
    }

    // Check for negative trends
    if (analysisResult.trendAnalysis) {
      Object.entries(analysisResult.trendAnalysis).forEach(([col, trend]) => {
        if (trend && trend.trend === 'ขาลง' && Math.abs(trend.growthRate) > 10) {
          alerts.push({
            type: 'trend',
            level: 'warning',
            message: `คอลัมน์ "${col}" มีแนวโน้มลดลง ${Math.abs(trend.growthRate)}%`
          });
        }
      });
    }

    return alerts;
  },

  /**
   * Analyze full dataset
   */
  analyzeDataset(rows, headers) {
    const analysis = {
      columnStats: {},
      correlations: {},
      trendAnalysis: {},
      anomalies: [],
      summary: ''
    };

    // Extract numeric columns
    const numericIndices = [];
    headers.forEach((header, idx) => {
      const values = rows.map(r => r[idx]);
      if (values.some(v => !isNaN(v) && typeof v === 'number')) {
        numericIndices.push({ idx, name: header });
      }
    });

    // Calculate stats for each numeric column
    numericIndices.forEach(({ idx, name }) => {
      const values = rows.map(r => r[idx]);
      analysis.columnStats[name] = this.calculateColumnStats(values);
    });

    // Calculate correlations
    if (numericIndices.length >= 2) {
      for (let i = 0; i < numericIndices.length; i++) {
        for (let j = i + 1; j < numericIndices.length; j++) {
          const col1 = rows.map(r => r[numericIndices[i].idx]);
          const col2 = rows.map(r => r[numericIndices[j].idx]);
          const corr = this.calculateCorrelation(col1, col2);
          if (corr !== null) {
            analysis.correlations[`${numericIndices[i].name} ↔ ${numericIndices[j].name}`] = corr;
          }
        }
      }
    }

    // Detect trends
    numericIndices.forEach(({ idx, name }) => {
      const values = rows.map(r => r[idx]);
      analysis.trendAnalysis[name] = this.detectTrend(values);
    });

    // Generate anomaly alerts
    analysis.anomalies = this.generateAnomalyAlerts(analysis);

    // Create summary
    analysis.summary = this.generateSummary(analysis, numericIndices.length);

    return analysis;
  },

  /**
   * Generate text summary
   */
  generateSummary(analysis, numericCount) {
    const stats = [];

    if (numericCount > 0) {
      stats.push(`📊 วิเคราะห์ ${numericCount} คอลัมน์ตัวเลข`);
    }

    if (Object.keys(analysis.correlations).length > 0) {
      const strongCorr = Object.entries(analysis.correlations)
        .filter(([_, corr]) => Math.abs(corr) > 0.7)
        .map(([col]) => col.split(' ↔ ')[0]);
      if (strongCorr.length > 0) {
        stats.push(`🔗 พบความสัมพันธ์อันแข็งแกร่ง ${strongCorr.length} รายการ`);
      }
    }

    if (analysis.anomalies.length > 0) {
      stats.push(`⚠️ พบ ${analysis.anomalies.length} ข้อเตือน`);
    }

    return stats.join(' • ') || 'ไม่มีข้อมูลตัวเลขในชุดข้อมูล';
  }
};
