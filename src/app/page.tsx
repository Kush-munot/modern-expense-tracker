/* eslint-disable react-hooks/exhaustive-deps */
"use client"
import Topbar from "@/components/Topbar/Topbar";
import "./page.css";
import React from "react";
import Dashboard from "@/components/Dashboard/Dashboard";




export default function Home() {
  const [sheetData, setSheetData] = React.useState([]);

  const handleAddTransaction = async () => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? '';
    try {
      const response = await fetch(apiUrl);

      if (!response.ok) {
        throw new Error('Network response was not ok');
      }
      const data = await response.json();
      setSheetData(data)
      console.log(sheetData);
    } catch (error) {
      console.log('Error:', error);
    }
  };

  React.useEffect(() => {
    handleAddTransaction();
  }, []);


  return (
    <div className="page">
      <Topbar onTransactionAdded={handleAddTransaction} transactions={sheetData} />
      <Dashboard rawTransactions={sheetData} />
    </div>
  );
}
