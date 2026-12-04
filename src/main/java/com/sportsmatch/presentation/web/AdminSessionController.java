package com.sportsmatch.presentation.web;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
public class AdminSessionController {

    @GetMapping("/sesion")
    public PerfilAdminResponse validarSesion(@AuthenticationPrincipal UserDetails usuario) {
        return new PerfilAdminResponse(usuario.getUsername(), "ADMIN");
    }
}
