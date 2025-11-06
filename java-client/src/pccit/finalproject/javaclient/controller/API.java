package pccit.finalproject.javaclient.controller;

import pccit.finalproject.javaclient.model.User;
import pccit.finalproject.javaclient.util.JSONUtils;

import java.io.*;
import java.net.HttpURLConnection;
import java.net.URI;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.List;

public class API {
    private static final String BASE_URL = "http://localhost:3000/api"; // 修改为你的实际端口
    private static String token;

    private static String sendRequest(String endpoint, String method, String body, boolean auth) throws IOException {
        URL url = new URL(BASE_URL + endpoint);
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setRequestMethod(method);
        conn.setRequestProperty("Content-Type", "application/json");
        if (auth && token != null) {
            conn.setRequestProperty("Authorization", "Bearer " + token);
        }
        conn.setDoInput(true);
        if (body != null) {
            conn.setDoOutput(true);
            try (OutputStream os = conn.getOutputStream()) {
                os.write(body.getBytes(StandardCharsets.UTF_8));
            }
        }

        try (InputStream is = conn.getResponseCode() < 400 ? conn.getInputStream() : conn.getErrorStream();
             BufferedReader reader = new BufferedReader(new InputStreamReader(is))) {
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) sb.append(line);
            return sb.toString();
        }
    }

    //登录时会请求后端并拿到 JWT token，
    //然后解析 payload 的 isAdmin 字段来判断是否为管理员，login 返回该判断结果
    public static boolean login(String username, String password) {
        try {
            String json = String.format("{\"username\":\"%s\",\"password\":\"%s\"}", username, password);
            String response = sendRequest("/login", "POST", json, false);
            java.util.Map<String, Object> responseMap = JSONUtils.toObject(response, java.util.Map.class);
            Object tObj = responseMap.get("token");
            token = tObj != null ? tObj.toString() : null;

            if (token == null) {
                // 没有拿到令牌，视为登录失败
                return false;
            }

            // 解析JWT token验证管理员权限
            boolean isAdmin = isCurrentUserAdmin();
            if (!isAdmin) {
                // 自动登出：清空不合格的令牌
                token = null;
            }
            return isAdmin;
        } catch (Exception e) {
            e.printStackTrace();
            // 自动登出：避免遗留错误状态的令牌
            token = null;
            return false;
        }
    }
    
    /**
     * 解析JWT token判断当前用户是否为管理员
     * @return true if user is admin, false otherwise
     */
    private static boolean isCurrentUserAdmin() {
        if (token == null) return false;
        
        try {
            // JWT token格式: header.payload.signature
            String[] parts = token.split("\\.");
            if (parts.length != 3) return false;
            
            // 解码payload部分（Base64URL编码）
            String payload = parts[1];
            // 处理Base64URL编码（替换字符并添加padding）
            payload = payload.replace('-', '+').replace('_', '/');
            while (payload.length() % 4 != 0) {
                payload += "=";
            }
            
            // 解码Base64
            byte[] decodedBytes = java.util.Base64.getDecoder().decode(payload);
            String decodedPayload = new String(decodedBytes, java.nio.charset.StandardCharsets.UTF_8);
            
            // 解析JSON获取isAdmin字段
            java.util.Map<String, Object> payloadMap = JSONUtils.toObject(decodedPayload, java.util.Map.class);
            Object isAdminObj = payloadMap.get("isAdmin");
            
            return isAdminObj != null && (Boolean) isAdminObj;
        } catch (Exception e) {
            System.err.println("Failed to parse JWT token: " + e.getMessage());
            return false;
        }
    }

    public static void logout() {
        token = null;
    }

    public static List<User> getAllUsers() throws IOException {
        try {
            String response = sendRequest("/admin/users", "GET", null, true);
            return JSONUtils.toList(response, User.class);
        } catch (Exception e) {
            throw new IOException("Failed to fetch users", e);
        }
    }

    public static boolean deleteUser(int userId) {
        try {
            sendRequest("/admin/users/" + userId, "DELETE", null, true);
            return true;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }

    public static byte[] getAvatar(String imageUrl) throws IOException {
        if (imageUrl == null || imageUrl.isBlank()) {
            throw new IOException("imageUrl is empty");
        }

        // URL encode the image path to handle spaces and special characters
        String encodedUrl = java.net.URLEncoder.encode(imageUrl, StandardCharsets.UTF_8)
                .replace("+", "%20")  // URLEncoder uses + for spaces, but URLs use %20
                .replace("%2F", "/"); // Don't encode forward slashes

        // Use URI.toURL() to avoid deprecated URL constructor
        URL url = URI.create(BASE_URL.replace("/api", "") + "/" + encodedUrl).toURL();
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        try (InputStream in = conn.getInputStream();
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[4096];
            int n;
            while ((n = in.read(buffer)) != -1) out.write(buffer, 0, n);
            return out.toByteArray();
        }
    }
    
}