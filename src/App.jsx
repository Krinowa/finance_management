import React from "react";
import { Table } from "antd";

const dataSource = [
  { key: "1", name: "John Doe", age: 32, address: "New York" },
  { key: "2", name: "Jane Smith", age: 28, address: "London" },
  { key: "3", name: "Mike Johnson", age: 45, address: "Sydney" },
];

const columns = [
  {
    title: "Name",
    dataIndex: "name",
    key: "name",
    filters: [
      { text: "John Doe", value: "John Doe" },
      { text: "Jane Smith", value: "Jane Smith" },
      { text: "Mike Johnson", value: "Mike Johnson" },
    ],
    onFilter: (value, record) => record.name.indexOf(value) === 0,
  },
  {
    title: "Age",
    dataIndex: "age",
    key: "age",
  },
  {
    title: "Address",
    dataIndex: "address",
    key: "address",
    filters: [
      { text: "New York", value: "New York" },
      { text: "London", value: "London" },
      { text: "Sydney", value: "Sydney" },
    ],
    onFilter: (value, record) => record.address.indexOf(value) === 0,
  },
];

export default function App() {
  return (
    <div style={{ minHeight: "100vh", padding: 20 }}>
      <h2>Ant Design Table with Filters</h2>
      <Table dataSource={dataSource} columns={columns} />
    </div>
  );
}
