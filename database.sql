-- database.sql
CREATE DATABASE IF NOT EXISTS hostel_management;
USE hostel_management;

CREATE TABLE IF NOT EXISTS student (
    Student_ID VARCHAR(20) PRIMARY KEY,
    Name VARCHAR(100),
    DOB DATE,
    Gender VARCHAR(10),
    Year INT,
    Password VARCHAR(255),
    Father_Name VARCHAR(100),
    Father_Phone VARCHAR(20),
    Mother_Name VARCHAR(100),
    Mother_Phone VARCHAR(20)
);

CREATE TABLE IF NOT EXISTS hostel (
    Hostel_ID INT AUTO_INCREMENT PRIMARY KEY,
    Hostel_Name VARCHAR(100),
    Blocks VARCHAR(50),
    Type VARCHAR(50),
    Location VARCHAR(255),
    Warden_ID INT
);

CREATE TABLE IF NOT EXISTS room (
    Room_ID INT AUTO_INCREMENT PRIMARY KEY,
    Room_No VARCHAR(20),
    Capacity INT,
    Floor INT,
    Status VARCHAR(20) DEFAULT 'Available',
    Hostel_ID INT,
    FOREIGN KEY (Hostel_ID) REFERENCES hostel(Hostel_ID)
);

CREATE TABLE IF NOT EXISTS admin (
  Admin_ID INT AUTO_INCREMENT PRIMARY KEY,
  Username VARCHAR(50) NOT NULL UNIQUE,
  Password VARCHAR(255) NOT NULL,
  Name VARCHAR(100),
  Created_At DATETIME DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mess (
    Mess_ID INT AUTO_INCREMENT PRIMARY KEY,
    Name VARCHAR(100),
    Type VARCHAR(50),
    Monthly_Fee DECIMAL(10,2)
);

CREATE TABLE IF NOT EXISTS payment (
    Payment_ID INT AUTO_INCREMENT PRIMARY KEY,
    Amount DECIMAL(10,2),
    Payment_Date DATETIME,
    Payment_Mode VARCHAR(50),
    Status VARCHAR(20),
    Student_ID VARCHAR(20),
    FOREIGN KEY (Student_ID) REFERENCES student(Student_ID)
);

CREATE TABLE IF NOT EXISTS room_allocation (
    Allocation_ID INT AUTO_INCREMENT PRIMARY KEY,
    Student_ID VARCHAR(20),
    Room_ID INT,
    Start_Date DATETIME,
    End_Date DATETIME NULL,
    FOREIGN KEY (Student_ID) REFERENCES student(Student_ID),
    FOREIGN KEY (Room_ID) REFERENCES room(Room_ID)
);

CREATE TABLE IF NOT EXISTS student_mess (
    Sub_ID INT AUTO_INCREMENT PRIMARY KEY,
    Student_ID VARCHAR(20),
    Mess_ID INT,
    Start_Date DATETIME,
    FOREIGN KEY (Student_ID) REFERENCES student(Student_ID),
    FOREIGN KEY (Mess_ID) REFERENCES mess(Mess_ID)
);

CREATE TABLE IF NOT EXISTS booking_requests (
  Request_ID INT AUTO_INCREMENT PRIMARY KEY,
  Student_ID VARCHAR(20),
  Hostel_ID INT,
  Room_ID INT,
  Mess_ID INT,
  Request_Date DATETIME DEFAULT NOW(),
  Status VARCHAR(20) DEFAULT 'Pending',
  FOREIGN KEY (Student_ID) REFERENCES student(Student_ID),
  FOREIGN KEY (Hostel_ID) REFERENCES hostel(Hostel_ID),
  FOREIGN KEY (Room_ID) REFERENCES room(Room_ID),
  FOREIGN KEY (Mess_ID) REFERENCES mess(Mess_ID)
);

CREATE TABLE IF NOT EXISTS student_phone (
    Student_ID VARCHAR(20),
    Phone_No VARCHAR(20),
    PRIMARY KEY (Student_ID, Phone_No),
    FOREIGN KEY (Student_ID) REFERENCES student(Student_ID)
);
