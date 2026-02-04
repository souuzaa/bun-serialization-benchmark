# bun-serialization-benchmark

Benchmarks comparing six serialization formats in JavaScript using [Bun](https://bun.sh) and [mitata](https://github.com/evanwashere/mitata).

## Formats

| Format | Library | Description |
|---|---|---|
| JSON | Native `JSON.stringify`/`JSON.parse` | Text-based baseline |
| MessagePack | [msgpackr](https://github.com/kriszyp/msgpackr) | Efficient binary format |
| CBOR | [cbor-x](https://github.com/kriszyp/cbor-x) | Concise Binary Object Representation |
| Protocol Buffers | [protobufjs](https://github.com/protobufjs/protobuf.js) | Google's schema-based binary format |
| Avro | [avsc](https://github.com/mtth/avsc) | Apache Avro schema-based format |
| BSON | [bson](https://github.com/mongodb/js-bson) | MongoDB's binary JSON |

## Prerequisites

- [Bun](https://bun.sh) v1.0+

## Setup

```bash
bun install
```

## Run

```bash
bun run index.ts
```

The benchmark outputs:

1. **Serialized sizes** for each format
2. **Boxplot visualizations** (via mitata) for serialization, deserialization, and round-trip
3. **Rankings** sorted from fastest/smallest to slowest/largest

## Test Data

A realistic payload mixing types and nesting: scalars (int, float, bool, string), arrays of strings, arrays of objects, and nested objects (~533 bytes as JSON).

## Sample Results

> Apple M4, Bun 1.3.1, arm64-darwin

### Serialized Sizes

```
  JSON            : 533 bytes
  MessagePack     : 438 bytes
  CBOR            : 439 bytes
  Protocol Buffers: 254 bytes
  Avro            : 219 bytes
  BSON            : 588 bytes
```

### Serialization

```
benchmark                   avg (min … max) p75 / p99    (min … top 1%)
------------------------------------------- -------------------------------
JSON.stringify               471.59 ns/iter 478.60 ns   █
                    (423.55 ns … 650.49 ns) 625.55 ns   █▆▇▇

MessagePack encode           953.83 ns/iter 962.74 ns    ▇█
                      (851.61 ns … 1.28 µs)   1.25 µs   ▅██▄▂

CBOR encode                    1.02 µs/iter   1.03 µs   ▄█
                      (936.06 ns … 1.28 µs)   1.27 µs  ████▄

Protobuf encode                1.38 µs/iter   1.29 µs   █
                    (959.00 ns … 484.38 µs)   3.54 µs  ▄█▂

Avro encode                  575.42 ns/iter 542.00 ns  █
                    (416.00 ns … 198.63 µs)   1.79 µs  █▂

BSON serialize                 2.01 µs/iter   1.96 µs  █
                      (1.58 µs … 516.71 µs)   4.71 µs  █▇
```

### Deserialization

```
JSON.parse                   885.34 ns/iter 905.65 ns   ▆▂▅█ ▆
                      (806.57 ns … 1.10 µs)   1.04 µs   ████▅█▇▆

MessagePack decode             2.21 µs/iter   2.25 µs     ▄█ ▂
                        (2.07 µs … 2.51 µs)   2.50 µs  ▆ ▆██ █

CBOR decode                    3.06 µs/iter   4.25 µs  █
                      (1.83 µs … 348.71 µs)   7.50 µs  █

Protobuf decode              759.01 ns/iter 781.65 ns   █
                      (683.87 ns … 1.05 µs) 953.79 ns  ▃██▆▃▃

Avro decode                  665.49 ns/iter 694.27 ns       █
                    (531.90 ns … 920.01 ns) 880.04 ns      ▄█▅ ▃

BSON deserialize               5.08 µs/iter   4.67 µs  █▃
                        (3.63 µs … 2.62 ms)  12.67 µs  ██
```

### Round-trip

```
JSON round-trip                1.42 µs/iter   1.46 µs     ██
                        (1.29 µs … 1.72 µs)   1.67 µs    ▄███▂▄█▂

MessagePack round-trip         3.24 µs/iter   3.32 µs    ▅█
                        (3.03 µs … 3.60 µs)   3.59 µs    ██▃▆█ ▆▃▆ ▃

CBOR round-trip                3.96 µs/iter   3.82 µs  █
                        (3.27 µs … 6.07 µs)   5.99 µs  █

Protobuf round-trip            2.10 µs/iter   2.17 µs   ▃█     ▃
                        (1.92 µs … 2.60 µs)   2.46 µs  ███▅█ █ █▂▂

Avro round-trip                1.35 µs/iter   1.36 µs  █
                        (1.23 µs … 2.35 µs)   2.20 µs ▂█▄

BSON round-trip                7.27 µs/iter   7.41 µs     █    █
                        (6.82 µs … 7.75 µs)   7.67 µs     █  █ █   ██
```

### Rankings

```
── Serialization ──

  #   Format                      avg
  ───────────────────────────────────
   1  JSON                  510.01 ns
   2  Avro                  530.35 ns
   3  MessagePack             1.01 µs
   4  CBOR                    1.05 µs
   5  Protobuf                1.39 µs
   6  BSON                    1.92 µs

── Deserialization ──

  #   Format                      avg
  ───────────────────────────────────
   1  Avro                  639.67 ns
   2  Protobuf              759.50 ns
   3  JSON                  913.44 ns
   4  MessagePack             2.21 µs
   5  CBOR                    4.73 µs
   6  BSON                    5.00 µs

── Round-trip ──

  #   Format                      avg
  ───────────────────────────────────
   1  Avro                    1.39 µs
   2  JSON                    1.45 µs
   3  Protobuf                2.20 µs
   4  MessagePack             3.32 µs
   5  CBOR                    5.26 µs
   6  BSON                    7.22 µs

── Serialized Size ──

  #   Format                     size
  ───────────────────────────────────
   1  Avro                  219 bytes
   2  Protobuf              254 bytes
   3  MessagePack           438 bytes
   4  CBOR                  439 bytes
   5  JSON                  533 bytes
   6  BSON                  588 bytes
```
