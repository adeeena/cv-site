import {NgModule} from '@angular/core';
import {BrowserModule} from '@angular/platform-browser';
import {AppRoutingModule} from './app-routing.module';
import {AppComponent} from './app.component';
import {HomeComponent} from './home/home.component';
import {BioComponent} from './bio/bio.component';
import {MetroMapComponent} from './metro-map/metro-map.component';

@NgModule({
  declarations: [
    AppComponent,
    HomeComponent,
    BioComponent,
    MetroMapComponent
  ],
  imports: [
    BrowserModule,
    AppRoutingModule
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
