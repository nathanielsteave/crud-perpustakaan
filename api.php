<?php
// Mengatur header agar outputnya berupa JSON
header('Content-Type: application/json');

// --- 1. Pengaturan Koneksi Database ---
$servername = "localhost";
$username = "root";
$password = ""; // Default XAMPP kosong
$dbname = "perpustakaan_db"; // Nama database dari Langkah 4

// Buat koneksi
$conn = new mysqli($servername, $username, $password, $dbname);

// Cek koneksi
if ($conn->connect_error) {
    echo json_encode(['success' => false, 'error' => 'Koneksi database gagal: ' . $conn->connect_error]);
    exit(); 
}

// Inisialisasi respons
$response = ['success' => false, 'error' => 'No action specified'];

// --- 2. Router API (Menangani Aksi CRUD) ---
if (isset($_POST['action'])) {
    $action = $_POST['action'];

    try {
        // Aksi: READ (Baca)
        if ($action == 'read') {
            // Perbarui SQL untuk mengurutkan berdasarkan createdAt (terbaru dulu)
            $sql = "SELECT * FROM books ORDER BY createdAt DESC";
            $result = $conn->query($sql);
            
            $books = [];
            if ($result->num_rows > 0) {
                while($row = $result->fetch_assoc()) {
                    $books[] = $row;
                }
            }
            $response = ['success' => true, 'data' => $books];
        }

        // Aksi: CREATE (Buat)
        elseif ($action == 'create') {
            $title = $_POST['title'];
            $author = $_POST['author'];
            $year = (int)$_POST['year'];

            // Gunakan prepared statements untuk keamanan
            $stmt = $conn->prepare("INSERT INTO books (title, author, year) VALUES (?, ?, ?)");
            $stmt->bind_param("ssi", $title, $author, $year);
            
            if ($stmt->execute()) {
                $response = ['success' => true];
            } else {
                throw new Exception("Gagal mengeksekusi statement: " . $stmt->error);
            }
            $stmt->close();
        }

        // Aksi: UPDATE (Perbarui isRead)
        elseif ($action == 'update') {
            $id = (int)$_POST['id'];
            $isRead = (int)$_POST['isRead']; // 0 atau 1

            $stmt = $conn->prepare("UPDATE books SET isRead = ? WHERE id = ?");
            $stmt->bind_param("ii", $isRead, $id);
            
            if ($stmt->execute()) {
                $response = ['success' => true];
            } else {
                throw new Exception("Gagal mengeksekusi statement: " . $stmt->error);
            }
            $stmt->close();
        }

        // Aksi: DELETE (Hapus)
        elseif ($action == 'delete') {
            $id = (int)$_POST['id'];

            $stmt = $conn->prepare("DELETE FROM books WHERE id = ?");
            $stmt->bind_param("i", $id);
            
            if ($stmt->execute()) {
                $response = ['success' => true];
            } else {
                throw new Exception("Gagal mengeksekusi statement: " . $stmt->error);
            }
            $stmt->close();
        }

    } catch (Exception $e) {
        $response = ['success' => false, 'error' => $e->getMessage()];
    }
}

// --- 3. Kirim Respons & Tutup Koneksi ---
echo json_encode($response);
$conn->close();
?>