package com.katopia.testapp;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class PostController {

    private final PostRepository postRepository;

    // 게시물 목록 조회 (최근 20개)
    @GetMapping("/posts")
    public ResponseEntity<List<Post>> getPosts() {
        List<Post> posts = postRepository.findTop20ByOrderByCreatedAtDesc();
        return ResponseEntity.ok(posts);
    }

    // 게시물 상세 조회
    @GetMapping("/posts/{id}")
    public ResponseEntity<?> getPost(@PathVariable Long id) {
        return postRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // 게시물 작성
    @PostMapping("/posts")
    public ResponseEntity<Post> createPost(@RequestBody PostRequest request) {
        Post post = new Post();
        post.setTitle(request.getTitle());
        post.setContent(request.getContent());
        post.setAuthor(request.getAuthor());

        Post savedPost = postRepository.save(post);
        return ResponseEntity.ok(savedPost);
    }

    // 검색
    @GetMapping("/search")
    public ResponseEntity<Map<String, Object>> search(@RequestParam String q) {
        List<Post> results = postRepository.searchByKeyword(q);

        Map<String, Object> response = new HashMap<>();
        response.put("keyword", q);
        response.put("count", results.size());
        response.put("results", results);

        return ResponseEntity.ok(response);
    }

    // 헬스체크
    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> health() {
        Map<String, String> response = new HashMap<>();
        response.put("status", "UP");
        response.put("service", "test-spring-app");
        return ResponseEntity.ok(response);
    }
}

// DTO 클래스
@lombok.Data
class PostRequest {
    private String title;
    private String content;
    private String author;
}
