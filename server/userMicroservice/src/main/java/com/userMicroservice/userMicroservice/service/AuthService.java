package com.userMicroservice.userMicroservice.service;

import com.userMicroservice.userMicroservice.dto.ChangePasswordRequest;
import com.userMicroservice.userMicroservice.dto.UserDto;
import com.userMicroservice.userMicroservice.entity.User;
import com.userMicroservice.userMicroservice.repositories.UserRepository;
import com.userMicroservice.userMicroservice.utils.BcryptUtil;
import com.userMicroservice.userMicroservice.utils.JwtTokenUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final JwtTokenUtil jwtTokenUtil;
    private final S3Client s3Client;

    @Value("${MEDIA_URL}")
    private String mediaUrl;

    public AuthService(UserRepository userRepository,
                       JwtTokenUtil jwtTokenUtil,
                       S3Client s3Client) {
        this.userRepository = userRepository;
        this.jwtTokenUtil = jwtTokenUtil;
        this.s3Client = s3Client;
    }

    // ========================
    // SIGNUP
    // ========================
    public ResponseEntity<Map<String, Object>> signup(UserDto userDto) {
        Map<String, Object> response = new HashMap<>();

        Optional<User> existingUser = userRepository.findByEmailId(userDto.getEmailId());
        if (existingUser.isPresent()) {
            response.put("status", "failed");
            response.put("message", "User already exists");
            return ResponseEntity.status(HttpStatus.CONFLICT).body(response);
        }

        User user = new User(
                userDto.getName(),
                userDto.getEmailId(),
                BcryptUtil.hashPassword(userDto.getPassword())
        );

        userRepository.save(user);

        // Generate Token
        String token = jwtTokenUtil.getToken(user);

        response.put("status", "success");
        response.put("message", "User created successfully");
        response.put("token", token); // Token sent in body for LocalStorage
        response.put("name", user.getName());
        response.put("emailId", user.getEmailId());

        return ResponseEntity.status(HttpStatus.CREATED)
                .header(HttpHeaders.SET_COOKIE, tokenCookie(token, 7 * 24 * 60 * 60).toString())
                .body(response);
    }

    // ========================
    // LOGIN
    // ========================
    public ResponseEntity<Map<String, Object>> login(UserDto userDto) {
        Map<String, Object> response = new HashMap<>();

        Optional<User> userOpt = userRepository.findByEmailId(userDto.getEmailId());
        if (userOpt.isEmpty()) {
            response.put("status", "failed");
            response.put("message", "User not found");
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        }

        User user = userOpt.get();
        if (!BcryptUtil.verify(userDto.getPassword(), user.getPassword())) {
            response.put("status", "failed");
            response.put("message", "Incorrect password");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }

        // Generate Token
        String token = jwtTokenUtil.getToken(user);

        response.put("status", "success");
        response.put("message", "Login successful");
        response.put("token", token); // Token sent in body for LocalStorage
        response.put("name", user.getName());
        response.put("emailId", user.getEmailId());

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, tokenCookie(token, 7 * 24 * 60 * 60).toString())
                .body(response);
    }

    public ResponseEntity<Map<String, Object>> logout() {
        Map<String, Object> response = new HashMap<>();
        response.put("status", "success");
        response.put("message", "Logged out");
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, tokenCookie("", 0).toString())
                .body(response);
    }

    // the other services read the token from this cookie (@CookieValue("token")).
    // client and api are on the same domain now, so Lax is enough
    private ResponseCookie tokenCookie(String token, long maxAgeSeconds) {
        return ResponseCookie.from("token", token)
                .httpOnly(true)
                .secure(true)
                .path("/")
                .sameSite("Lax")
                .maxAge(maxAgeSeconds)
                .build();
    }


    // ========================
    // CHANGE PASSWORD
    // ========================
    public ResponseEntity<Map<String, Object>> changePassword(String token, ChangePasswordRequest request) {
        Map<String, Object> response = new HashMap<>();

        User user;
        try {
            user = userRepository.findById(jwtTokenUtil.getUser(token).getUserId()).orElseThrow();
        } catch (Exception e) {
            response.put("status", "failed");
            response.put("message", "Invalid or expired session");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }

        if (request.getCurrentPassword() == null || !BcryptUtil.verify(request.getCurrentPassword(), user.getPassword())) {
            response.put("status", "failed");
            response.put("message", "Current password is incorrect");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }

        String newPassword = request.getNewPassword();
        if (newPassword == null || newPassword.length() < 8) {
            response.put("status", "failed");
            response.put("message", "New password must be at least 8 characters");
            return ResponseEntity.badRequest().body(response);
        }

        user.setPassword(BcryptUtil.hashPassword(newPassword));
        userRepository.save(user);

        response.put("status", "success");
        response.put("message", "Password changed");
        return ResponseEntity.ok(response);
    }

    // ========================
    // GET USER
    // ========================
    public ResponseEntity<Map<String, Object>> getUser(String token) {
        Map<String, Object> response = new HashMap<>();

        try {
            // jwtTokenUtil extracts user from the 'Bearer' string
            User user = jwtTokenUtil.getUser(token);

            response.put("status", "success");
            response.put("userId", user.getUserId());
            response.put("name", user.getName());
            response.put("emailId", user.getEmailId());
            response.put("channelPictureUrl", user.getChannelPictureUrl());

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            response.put("status", "failed");
            response.put("message", "Invalid or expired session");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }
    }

    // ========================
    // UPDATE USER (MVC)
    // ========================
    public ResponseEntity<?> updateUser(String token,
                                        MultipartFile channelPicture,
                                        String name) {
        Map<String, Object> response = new HashMap<>();

        try {
            User user = jwtTokenUtil.getUser(token);

            if (channelPicture != null && !channelPicture.isEmpty()) {
                if (channelPicture.getContentType() == null || !channelPicture.getContentType().startsWith("image/")) {
                    return ResponseEntity.badRequest().body("Only image files are allowed");
                }

                String original = channelPicture.getOriginalFilename();
                String extension = (original != null && original.contains("."))
                        ? original.substring(original.lastIndexOf(".")) : "";

                String s3Key = String.format("users/%d/channel/avatar_%d%s",
                        user.getUserId(), System.currentTimeMillis(), extension);

                s3Client.putObject(
                        PutObjectRequest.builder()
                                .bucket("newtube-videos")
                                .key(s3Key)
                                .contentType(channelPicture.getContentType())
                                .cacheControl("public, max-age=31536000")
                                .build(),
                        software.amazon.awssdk.core.sync.RequestBody.fromBytes(channelPicture.getBytes())
                );

                user.setChannelPictureUrl(mediaUrl + "/" + s3Key);
            }

            if (name != null && !name.isBlank()) {
                user.setName(name.trim());
            }

            userRepository.save(user);

            response.put("status", "success");
            response.put("userId", user.getUserId());
            response.put("name", user.getName());
            response.put("channelPictureUrl", user.getChannelPictureUrl());

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            response.put("status", "failed");
            response.put("message", "Update failed");
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    public ResponseEntity<Map<String, Object>> findUserById(Long userId) {
        Map<String, Object> response = new HashMap<>();
        return userRepository.findById(userId)
                .map(user -> {
                    response.put("status", "success");
                    response.put("userId", user.getUserId());
                    response.put("name", user.getName());
                    response.put("channelPictureUrl", user.getChannelPictureUrl());
                    return ResponseEntity.ok(response);
                })
                .orElseGet(() -> {
                    response.put("status", "failed");
                    response.put("message", "User not found");
                    return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
                });
    }
}
