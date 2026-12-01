CREATE TABLE IF NOT EXISTS stock_prices (
    symbol TEXT NOT NULL,
    trading_date DATE NOT NULL,
    open NUMERIC(18, 6),
    high NUMERIC(18, 6),
    low NUMERIC(18, 6),
    close NUMERIC(18, 6),
    volume BIGINT,
    source TEXT NOT NULL DEFAULT 'alpha_vantage',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (symbol, trading_date)
);

CREATE TABLE IF NOT EXISTS technical_indicators (
    symbol TEXT NOT NULL,
    trading_date DATE NOT NULL,
    sma_20 NUMERIC(18, 6),
    sma_50 NUMERIC(18, 6),
    macd NUMERIC(18, 6),
    macd_signal NUMERIC(18, 6),
    macd_histogram NUMERIC(18, 6),
    rsi_14 NUMERIC(18, 6),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (symbol, trading_date),
    FOREIGN KEY (symbol, trading_date)
        REFERENCES stock_prices (symbol, trading_date)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_stock_prices_symbol_date
    ON stock_prices (symbol, trading_date DESC);

CREATE TABLE IF NOT EXISTS technical_signals (
    id BIGSERIAL PRIMARY KEY,
    symbol TEXT NOT NULL,
    trading_date DATE NOT NULL,
    signal_type TEXT NOT NULL
        CHECK (signal_type IN ('MACD_ALCISTA', 'MACD_BAJISTA')),
    macd NUMERIC(18, 6),
    macd_signal NUMERIC(18, 6),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (symbol, trading_date, signal_type)
);
