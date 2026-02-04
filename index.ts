import { run, bench, boxplot, barplot } from "mitata";
import { pack, unpack } from "msgpackr";
import { encode as cborEncode, decode as cborDecode } from "cbor-x";
import protobuf from "protobufjs";
import avsc from "avsc";
import { BSON } from "bson";

// ---------------------------------------------------------------------------
// Test data — a realistic payload mixing strings, numbers, booleans,
// nested objects and arrays.
// ---------------------------------------------------------------------------
const testData = {
  id: 12345,
  name: "John Doe",
  email: "john.doe@example.com",
  active: true,
  age: 30,
  score: 98.6,
  tags: ["developer", "typescript", "bun", "benchmarking"],
  address: {
    street: "123 Main St",
    city: "Springfield",
    state: "IL",
    zip: "62701",
    country: "US",
  },
  orders: [
    { orderId: 1001, product: "Laptop", price: 1299.99, qty: 1 },
    { orderId: 1002, product: "Mouse", price: 29.99, qty: 2 },
    { orderId: 1003, product: "Keyboard", price: 79.99, qty: 1 },
  ],
  metadata: {
    createdAt: "2025-01-15T10:30:00Z",
    updatedAt: "2025-06-20T14:45:00Z",
    version: 3,
  },
};

// ---------------------------------------------------------------------------
// 1. JSON  (native – baseline)
// ---------------------------------------------------------------------------
const jsonSerialized = JSON.stringify(testData);

// ---------------------------------------------------------------------------
// 2. MessagePack  (msgpackr)
// ---------------------------------------------------------------------------
const msgpackSerialized = pack(testData);

// ---------------------------------------------------------------------------
// 3. CBOR  (cbor-x)
// ---------------------------------------------------------------------------
const cborSerialized = cborEncode(testData);

// ---------------------------------------------------------------------------
// 4. Protocol Buffers  (protobufjs – runtime schema)
// ---------------------------------------------------------------------------
const Address = new protobuf.Type("Address")
  .add(new protobuf.Field("street", 1, "string"))
  .add(new protobuf.Field("city", 2, "string"))
  .add(new protobuf.Field("state", 3, "string"))
  .add(new protobuf.Field("zip", 4, "string"))
  .add(new protobuf.Field("country", 5, "string"));

const Order = new protobuf.Type("Order")
  .add(new protobuf.Field("orderId", 1, "int32"))
  .add(new protobuf.Field("product", 2, "string"))
  .add(new protobuf.Field("price", 3, "double"))
  .add(new protobuf.Field("qty", 4, "int32"));

const Metadata = new protobuf.Type("Metadata")
  .add(new protobuf.Field("createdAt", 1, "string"))
  .add(new protobuf.Field("updatedAt", 2, "string"))
  .add(new protobuf.Field("version", 3, "int32"));

const Person = new protobuf.Type("Person")
  .add(new protobuf.Field("id", 1, "int32"))
  .add(new protobuf.Field("name", 2, "string"))
  .add(new protobuf.Field("email", 3, "string"))
  .add(new protobuf.Field("active", 4, "bool"))
  .add(new protobuf.Field("age", 5, "int32"))
  .add(new protobuf.Field("score", 6, "double"))
  .add(new protobuf.Field("tags", 7, "string", "repeated"))
  .add(Address)
  .add(new protobuf.Field("address", 8, "Address"))
  .add(Order)
  .add(new protobuf.Field("orders", 9, "Order", "repeated"))
  .add(Metadata)
  .add(new protobuf.Field("metadata", 10, "Metadata"));

new protobuf.Root().add(Person);

const protoMessage = Person.create(testData);
const protoSerialized = Person.encode(protoMessage).finish();

// ---------------------------------------------------------------------------
// 5. Avro  (avsc)
// ---------------------------------------------------------------------------
const avroType = avsc.Type.forSchema({
  type: "record",
  name: "Person",
  fields: [
    { name: "id", type: "int" },
    { name: "name", type: "string" },
    { name: "email", type: "string" },
    { name: "active", type: "boolean" },
    { name: "age", type: "int" },
    { name: "score", type: "double" },
    { name: "tags", type: { type: "array", items: "string" } },
    {
      name: "address",
      type: {
        type: "record",
        name: "Address",
        fields: [
          { name: "street", type: "string" },
          { name: "city", type: "string" },
          { name: "state", type: "string" },
          { name: "zip", type: "string" },
          { name: "country", type: "string" },
        ],
      },
    },
    {
      name: "orders",
      type: {
        type: "array",
        items: {
          type: "record",
          name: "Order",
          fields: [
            { name: "orderId", type: "int" },
            { name: "product", type: "string" },
            { name: "price", type: "double" },
            { name: "qty", type: "int" },
          ],
        },
      },
    },
    {
      name: "metadata",
      type: {
        type: "record",
        name: "Metadata",
        fields: [
          { name: "createdAt", type: "string" },
          { name: "updatedAt", type: "string" },
          { name: "version", type: "int" },
        ],
      },
    },
  ],
});

const avroSerialized = avroType.toBuffer(testData);

// ---------------------------------------------------------------------------
// 6. BSON  (bson — MongoDB's binary JSON)
// ---------------------------------------------------------------------------
const bsonSerialized = BSON.serialize(testData);

// ---------------------------------------------------------------------------
// Print serialized sizes for reference
// ---------------------------------------------------------------------------
console.log("=== Serialized Sizes (bytes) ===\n");
console.log(`  JSON            : ${Buffer.byteLength(jsonSerialized)} bytes`);
console.log(`  MessagePack     : ${msgpackSerialized.byteLength} bytes`);
console.log(`  CBOR            : ${cborSerialized.byteLength} bytes`);
console.log(`  Protocol Buffers: ${protoSerialized.byteLength} bytes`);
console.log(`  Avro            : ${avroSerialized.byteLength} bytes`);
console.log(`  BSON            : ${bsonSerialized.byteLength} bytes`);
console.log();

// ---------------------------------------------------------------------------
// Benchmarks
// ---------------------------------------------------------------------------

// ---- Serialization --------------------------------------------------------
boxplot(() => {
  bench("JSON.stringify", () => {
    JSON.stringify(testData);
  });

  bench("MessagePack encode", () => {
    pack(testData);
  });

  bench("CBOR encode", () => {
    cborEncode(testData);
  });

  bench("Protobuf encode", () => {
    Person.encode(Person.create(testData)).finish();
  });

  bench("Avro encode", () => {
    avroType.toBuffer(testData);
  });

  bench("BSON serialize", () => {
    BSON.serialize(testData);
  });
});

// ---- Deserialization ------------------------------------------------------
boxplot(() => {
  bench("JSON.parse", () => {
    JSON.parse(jsonSerialized);
  });

  bench("MessagePack decode", () => {
    unpack(msgpackSerialized);
  });

  bench("CBOR decode", () => {
    cborDecode(cborSerialized);
  });

  bench("Protobuf decode", () => {
    Person.decode(protoSerialized);
  });

  bench("Avro decode", () => {
    avroType.fromBuffer(avroSerialized);
  });

  bench("BSON deserialize", () => {
    BSON.deserialize(bsonSerialized);
  });
});

// ---- Round-trip (serialize + deserialize) ---------------------------------
boxplot(() => {
  bench("JSON round-trip", () => {
    JSON.parse(JSON.stringify(testData));
  });

  bench("MessagePack round-trip", () => {
    unpack(pack(testData));
  });

  bench("CBOR round-trip", () => {
    cborDecode(cborEncode(testData));
  });

  bench("Protobuf round-trip", () => {
    Person.decode(Person.encode(Person.create(testData)).finish());
  });

  bench("Avro round-trip", () => {
    avroType.fromBuffer(avroType.toBuffer(testData));
  });

  bench("BSON round-trip", () => {
    BSON.deserialize(BSON.serialize(testData));
  });
});

await run();

// ---------------------------------------------------------------------------
// Ranking — measure each operation and print sorted tables
// ---------------------------------------------------------------------------

function measure(fn: () => void, iterations = 50_000): number {
  // Warmup
  for (let i = 0; i < 1_000; i++) fn();

  const start = Bun.nanoseconds();
  for (let i = 0; i < iterations; i++) fn();
  const elapsed = Bun.nanoseconds() - start;
  return elapsed / iterations; // avg ns per iteration
}

function formatNs(ns: number): string {
  if (ns >= 1_000_000) return `${(ns / 1_000_000).toFixed(2)} ms`;
  if (ns >= 1_000) return `${(ns / 1_000).toFixed(2)} µs`;
  return `${ns.toFixed(2)} ns`;
}

const formats = [
  "JSON",
  "MessagePack",
  "CBOR",
  "Protobuf",
  "Avro",
  "BSON",
] as const;

const serializeTimes = [
  measure(() => {
    JSON.stringify(testData);
  }),
  measure(() => {
    pack(testData);
  }),
  measure(() => {
    cborEncode(testData);
  }),
  measure(() => {
    Person.encode(Person.create(testData)).finish();
  }),
  measure(() => {
    avroType.toBuffer(testData);
  }),
  measure(() => {
    BSON.serialize(testData);
  }),
];

const deserializeTimes = [
  measure(() => {
    JSON.parse(jsonSerialized);
  }),
  measure(() => {
    unpack(msgpackSerialized);
  }),
  measure(() => {
    cborDecode(cborSerialized);
  }),
  measure(() => {
    Person.decode(protoSerialized);
  }),
  measure(() => {
    avroType.fromBuffer(avroSerialized);
  }),
  measure(() => {
    BSON.deserialize(bsonSerialized);
  }),
];

const roundTripTimes = [
  measure(() => {
    JSON.parse(JSON.stringify(testData));
  }),
  measure(() => {
    unpack(pack(testData));
  }),
  measure(() => {
    cborDecode(cborEncode(testData));
  }),
  measure(() => {
    Person.decode(Person.encode(Person.create(testData)).finish());
  }),
  measure(() => {
    avroType.fromBuffer(avroType.toBuffer(testData));
  }),
  measure(() => {
    BSON.deserialize(BSON.serialize(testData));
  }),
];

const sizes = [
  Buffer.byteLength(jsonSerialized),
  msgpackSerialized.byteLength,
  cborSerialized.byteLength,
  protoSerialized.byteLength,
  avroSerialized.byteLength,
  bsonSerialized.byteLength,
];

function printRanking(title: string, values: number[], unit: "time" | "bytes") {
  const indexed = formats.map((name, i) => ({ name, value: values[i] }));
  indexed.sort((a, b) => a.value - b.value);

  const nameWidth = 18;
  const label = unit === "time" ? "avg" : "size";

  console.log(`  #   ${"Format".padEnd(nameWidth)} ${label.padStart(12)}`);
  console.log(`  ${"─".repeat(3)}─${"─".repeat(nameWidth)}─${"─".repeat(12)}`);
  for (let i = 0; i < indexed.length; i++) {
    const { name, value } = indexed[i];
    const formatted = unit === "time" ? formatNs(value) : `${value} bytes`;
    console.log(
      `  ${String(i + 1).padStart(2)}  ${name.padEnd(nameWidth)} ${formatted.padStart(12)}`,
    );
  }
  console.log();
}

console.log("\n=== Rankings (fastest/smallest → slowest/largest) ===\n");

console.log("── Serialization ──\n");
printRanking("Serialization", serializeTimes, "time");

console.log("── Deserialization ──\n");
printRanking("Deserialization", deserializeTimes, "time");

console.log("── Round-trip ──\n");
printRanking("Round-trip", roundTripTimes, "time");

console.log("── Serialized Size ──\n");
printRanking("Size", sizes, "bytes");
